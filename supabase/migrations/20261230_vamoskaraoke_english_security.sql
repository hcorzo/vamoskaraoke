-- Stop public party listing, and rate-limit code lookup and join by hashed network id.
-- Run this in the Supabase SQL editor after deploying the matching site code.

revoke select on public.parties from anon, authenticated;

drop function if exists public.join_party(text, text, text, text, text, text, text, text, text, text);
drop function if exists public.get_party_by_code(text);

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
  p_source text default null,
  p_ip_hash text default null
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
  v_ip_hash text := public.clean_usage_text(p_ip_hash, 80);
  v_party public.parties%rowtype;
  v_guest uuid;
  v_guest_count integer;
begin
  perform public.reject_bot(p_website);
  if v_client_key is not null then
    perform public.check_rate_limit('join_party', v_client_key, 20, interval '1 hour');
  end if;
  if v_ip_hash is not null then
    perform public.check_rate_limit('join_party_ip', v_ip_hash, 40, interval '1 hour');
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

create function public.get_party_by_code(
  p_code text,
  p_client_key text default null,
  p_ip_hash text default null
)
returns table (
  id uuid,
  code text,
  organizer_name text,
  closed_at timestamptz,
  created_at timestamptz,
  is_closed boolean
)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_code text := trim(p_code);
  v_client_key text := public.clean_usage_text(p_client_key, 80);
  v_ip_hash text := public.clean_usage_text(p_ip_hash, 80);
  v_party public.parties%rowtype;
begin
  if v_client_key is not null then
    perform public.check_rate_limit('lookup_party', v_client_key, 30, interval '1 hour');
  end if;
  if v_ip_hash is not null then
    perform public.check_rate_limit('lookup_party_ip', v_ip_hash, 60, interval '1 hour');
  end if;

  select * into v_party from public.parties where parties.code = v_code;
  if not found then
    raise exception 'party not found';
  end if;

  id := v_party.id;
  code := v_party.code;
  organizer_name := coalesce(v_party.organizer_name, '');
  closed_at := v_party.closed_at;
  created_at := v_party.created_at;
  is_closed := public.party_is_closed(v_party);
  return next;
end;
$$;

grant execute on function public.join_party(text, text, text, text, text, text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.get_party_by_code(text, text, text) to anon, authenticated;
