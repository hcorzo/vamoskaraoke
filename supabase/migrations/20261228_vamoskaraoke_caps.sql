create table if not exists public.rate_limits (
  bucket text not null,
  client_key text not null,
  window_start timestamptz not null,
  hit_count integer not null,
  primary key (bucket, client_key, window_start)
);

alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;

create or replace function public.check_rate_limit(
  p_bucket text,
  p_client_key text,
  p_limit integer,
  p_window interval
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_key text := trim(p_client_key);
  v_window timestamptz := date_trunc('hour', now());
  v_count integer;
begin
  if v_key is null or char_length(v_key) < 8 or char_length(v_key) > 80 then
    raise exception 'client key required';
  end if;

  insert into public.rate_limits (bucket, client_key, window_start, hit_count)
  values (p_bucket, v_key, v_window, 1)
  on conflict (bucket, client_key, window_start)
  do update set hit_count = public.rate_limits.hit_count + 1
  returning hit_count into v_count;

  if v_count > p_limit then
    raise exception 'rate limited';
  end if;
end;
$$;

create or replace function public.reject_bot(p_website text)
returns void
language plpgsql
immutable
as $$
begin
  if p_website is not null and trim(p_website) <> '' then
    raise exception 'bot rejected';
  end if;
end;
$$;

drop function if exists public.create_party(text);
drop function if exists public.join_party(text, text);
drop function if exists public.add_queue_item(uuid, uuid, text, text, text);

create or replace function public.create_party(
  p_display_name text,
  p_client_key text default null,
  p_website text default ''
)
returns table (party_id uuid, code text, guest_id uuid, organizer_secret text)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_name text := trim(p_display_name);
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
      insert into public.parties (code, organizer_secret_hash)
      values (v_code, public.hash_secret(v_secret))
      returning id into v_party;
      exit;
    exception when unique_violation then
      if v_attempt > 20 then
        raise exception 'could not allocate party code';
      end if;
    end;
  end loop;

  insert into public.guests (party_id, display_name)
  values (v_party, v_name)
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
  p_website text default ''
)
returns table (party_id uuid, code text, guest_id uuid)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_name text := trim(p_display_name);
  v_code text := trim(p_code);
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
  if v_party.created_at < now() - interval '36 hours' then
    raise exception 'party closed';
  end if;

  select count(*) into v_guest_count from public.guests as guests where guests.party_id = v_party.id;
  if v_guest_count >= 40 then
    raise exception 'party full';
  end if;

  insert into public.guests (party_id, display_name)
  values (v_party.id, v_name)
  returning id into v_guest;

  party_id := v_party.id;
  code := v_party.code;
  guest_id := v_guest;
  return next;
end;
$$;

create or replace function public.add_queue_item(
  p_party_id uuid,
  p_guest_id uuid,
  p_display_name text,
  p_title text,
  p_artist text,
  p_client_key text default null,
  p_website text default ''
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_title text := trim(p_title);
  v_artist text := coalesce(trim(p_artist), '');
  v_name text := trim(p_display_name);
  v_pos int;
  v_id uuid;
  v_queue_count integer;
  v_guest_songs integer;
  v_created timestamptz;
begin
  perform public.reject_bot(p_website);
  if p_client_key is not null then
    perform public.check_rate_limit('add_queue_item', p_client_key, 40, interval '1 hour');
  end if;

  if v_title is null or v_title = '' then
    raise exception 'song title required';
  end if;
  if char_length(v_title) > 80 then
    raise exception 'song title too long';
  end if;
  if char_length(v_artist) > 80 then
    raise exception 'artist too long';
  end if;
  if v_name is null or v_name = '' or char_length(v_name) > 40 then
    raise exception 'display name too long';
  end if;

  if not exists (
    select 1 from public.guests
    where id = p_guest_id and party_id = p_party_id
  ) then
    raise exception 'guest not in party';
  end if;

  select created_at into v_created from public.parties where id = p_party_id;
  if v_created is null or v_created < now() - interval '36 hours' then
    raise exception 'party closed';
  end if;

  select count(*) into v_queue_count
  from public.queue_items
  where party_id = p_party_id and status in ('waiting', 'current');
  if v_queue_count >= 80 then
    raise exception 'queue full';
  end if;

  select count(*) into v_guest_songs
  from public.queue_items
  where party_id = p_party_id
    and guest_id = p_guest_id
    and status in ('waiting', 'current');
  if v_guest_songs >= 12 then
    raise exception 'guest song limit';
  end if;

  select coalesce(max(position), 0) + 1 into v_pos
  from public.queue_items
  where party_id = p_party_id;

  insert into public.queue_items (
    party_id, guest_id, display_name, title, artist, position, status
  ) values (
    p_party_id, p_guest_id, v_name, v_title, v_artist, v_pos, 'waiting'
  ) returning id into v_id;

  return v_id;
end;
$$;

create or replace function public.get_party_by_code(p_code text)
returns table (id uuid, code text)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_code text := trim(p_code);
  v_party public.parties%rowtype;
begin
  select * into v_party from public.parties where parties.code = v_code;
  if not found then
    raise exception 'party not found';
  end if;
  if v_party.created_at < now() - interval '36 hours' then
    raise exception 'party closed';
  end if;

  id := v_party.id;
  code := v_party.code;
  return next;
end;
$$;

revoke select on public.guests from anon, authenticated;

revoke all on function public.check_rate_limit(text, text, integer, interval) from public, anon, authenticated;
revoke all on function public.reject_bot(text) from public, anon, authenticated;

grant execute on function public.create_party(text, text, text) to anon, authenticated;
grant execute on function public.join_party(text, text, text, text) to anon, authenticated;
grant execute on function public.add_queue_item(uuid, uuid, text, text, text, text, text) to anon, authenticated;
grant execute on function public.get_party_by_code(text) to anon, authenticated;
