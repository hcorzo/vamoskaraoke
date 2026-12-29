alter table public.parties
  add column if not exists created_locale text;

alter table public.parties
  add column if not exists created_country text;

alter table public.parties
  add column if not exists created_region text;

alter table public.parties
  add column if not exists created_device text;

alter table public.parties
  add column if not exists created_timezone text;

alter table public.parties
  add column if not exists created_source text;

alter table public.parties
  add column if not exists created_client_key text;

alter table public.guests
  add column if not exists joined_locale text;

alter table public.guests
  add column if not exists joined_country text;

alter table public.guests
  add column if not exists joined_region text;

alter table public.guests
  add column if not exists joined_device text;

alter table public.guests
  add column if not exists joined_timezone text;

alter table public.guests
  add column if not exists joined_source text;

alter table public.guests
  add column if not exists joined_client_key text;

drop function if exists public.create_party(text, text, text);
drop function if exists public.create_party(text, text, text, text);
drop function if exists public.join_party(text, text, text, text);
drop function if exists public.join_party(text, text, text, text, text);

create or replace function public.clean_usage_text(p_value text, p_max integer)
returns text
language sql
immutable
as $$
  select nullif(left(trim(coalesce(p_value, '')), p_max), '');
$$;

create or replace function public.create_party(
  p_display_name text,
  p_client_key text default null,
  p_website text default '',
  p_locale text default null,
  p_country text default null,
  p_region text default null,
  p_device text default null,
  p_timezone text default null,
  p_source text default null
)
returns table (party_id uuid, code text, guest_id uuid, organizer_secret text)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_name text := trim(p_display_name);
  v_locale text := case when lower(trim(coalesce(p_locale, ''))) = 'en' then 'en' else 'es' end;
  v_country text := upper(public.clean_usage_text(p_country, 2));
  v_region text := public.clean_usage_text(p_region, 80);
  v_device text := case
    when lower(trim(coalesce(p_device, ''))) in ('phone', 'tablet', 'desktop')
      then lower(trim(p_device))
    else null
  end;
  v_timezone text := public.clean_usage_text(p_timezone, 80);
  v_source text := case
    when lower(trim(coalesce(p_source, ''))) in ('create', 'share_link', 'typed_code')
      then lower(trim(p_source))
    else 'create'
  end;
  v_client_key text := public.clean_usage_text(p_client_key, 80);
  v_code text;
  v_secret text := gen_random_uuid()::text;
  v_party uuid;
  v_guest uuid;
  v_attempt int := 0;
begin
  perform public.reject_bot(p_website);
  if p_client_key is not null then
    perform public.check_rate_limit('create_party', p_client_key, 5, interval '1 hour');
  end if;

  if v_name is null or v_name = '' then
    raise exception 'display name required';
  end if;
  if char_length(v_name) > 40 then
    raise exception 'display name too long';
  end if;

  loop
    v_attempt := v_attempt + 1;
    v_code := lpad((floor(random() * 1000000))::int::text, 6, '0');
    begin
      insert into public.parties (
        code, organizer_secret_hash, organizer_name, created_locale, created_country,
        created_region, created_device, created_timezone, created_source, created_client_key
      )
      values (
        v_code, public.hash_secret(v_secret), v_name, v_locale, v_country,
        v_region, v_device, v_timezone, v_source, v_client_key
      )
      returning id into v_party;
      exit;
    exception when unique_violation then
      if v_attempt > 20 then
        raise exception 'could not allocate party code';
      end if;
    end;
  end loop;

  insert into public.guests (
    party_id, display_name, joined_locale, joined_country, joined_region,
    joined_device, joined_timezone, joined_source, joined_client_key
  )
  values (
    v_party, v_name, v_locale, v_country, v_region,
    v_device, v_timezone, v_source, v_client_key
  )
  returning id into v_guest;

  party_id := v_party;
  code := v_code;
  guest_id := v_guest;
  organizer_secret := v_secret;
  return next;
end;
$$;

create or replace function public.join_party(
  p_code text,
  p_display_name text,
  p_client_key text default null,
  p_website text default '',
  p_locale text default null,
  p_country text default null,
  p_region text default null,
  p_device text default null,
  p_timezone text default null,
  p_source text default null
)
returns table (party_id uuid, code text, guest_id uuid)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_name text := trim(p_display_name);
  v_code text := trim(p_code);
  v_locale text := case when lower(trim(coalesce(p_locale, ''))) = 'en' then 'en' else 'es' end;
  v_country text := upper(public.clean_usage_text(p_country, 2));
  v_region text := public.clean_usage_text(p_region, 80);
  v_device text := case
    when lower(trim(coalesce(p_device, ''))) in ('phone', 'tablet', 'desktop')
      then lower(trim(p_device))
    else null
  end;
  v_timezone text := public.clean_usage_text(p_timezone, 80);
  v_source text := case
    when lower(trim(coalesce(p_source, ''))) in ('create', 'share_link', 'typed_code')
      then lower(trim(p_source))
    else 'typed_code'
  end;
  v_client_key text := public.clean_usage_text(p_client_key, 80);
  v_party public.parties%rowtype;
  v_guest uuid;
  v_guest_count integer;
begin
  perform public.reject_bot(p_website);
  if p_client_key is not null then
    perform public.check_rate_limit('join_party', p_client_key, 20, interval '1 hour');
  end if;

  if v_name is null or v_name = '' then
    raise exception 'display name required';
  end if;
  if char_length(v_name) > 40 then
    raise exception 'display name too long';
  end if;

  select * into v_party from public.parties where parties.code = v_code;
  if not found then
    raise exception 'party not found';
  end if;
  if public.party_is_closed(v_party) then
    raise exception 'party closed';
  end if;

  select count(*) into v_guest_count from public.guests as guests where guests.party_id = v_party.id;
  if v_guest_count >= 40 then
    raise exception 'party full';
  end if;

  insert into public.guests (
    party_id, display_name, joined_locale, joined_country, joined_region,
    joined_device, joined_timezone, joined_source, joined_client_key
  )
  values (
    v_party.id, v_name, v_locale, v_country, v_region,
    v_device, v_timezone, v_source, v_client_key
  )
  returning id into v_guest;

  party_id := v_party.id;
  code := v_party.code;
  guest_id := v_guest;
  return next;
end;
$$;

-- Run 20261229_vamoskaraoke_organizer_auth.sql after this file so create_party requires a confirmed organizer email.
grant execute on function public.create_party(text, text, text, text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.join_party(text, text, text, text, text, text, text, text, text, text) to anon, authenticated;
revoke all on function public.clean_usage_text(text, integer) from public, anon, authenticated;
