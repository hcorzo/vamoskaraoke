alter table public.parties
  add column if not exists organizer_name text;

alter table public.parties
  add column if not exists closed_at timestamptz;

alter table public.queue_items
  add column if not exists added_at timestamptz not null default now();

alter table public.queue_items
  add column if not exists current_at timestamptz;

update public.parties as parties
set organizer_name = guests.display_name
from public.guests as guests
where guests.party_id = parties.id
  and guests.joined_at = (
    select min(first_guest.joined_at)
    from public.guests as first_guest
    where first_guest.party_id = parties.id
  )
  and (parties.organizer_name is null or parties.organizer_name = '');

grant select (id, code, current_queue_item_id, created_at, organizer_name, closed_at)
  on public.parties to anon, authenticated;

create or replace function public.party_is_closed(p_party public.parties)
returns boolean
language sql
stable
as $$
  select p_party.closed_at is not null
    or p_party.created_at < now() - interval '36 hours';
$$;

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
      insert into public.parties (code, organizer_secret_hash, organizer_name)
      values (v_code, public.hash_secret(v_secret), v_name)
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
  if public.party_is_closed(v_party) then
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
  v_party public.parties%rowtype;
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

  select * into v_party from public.parties where id = p_party_id;
  if not found or public.party_is_closed(v_party) then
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
    party_id, guest_id, display_name, title, artist, position, status, added_at
  ) values (
    p_party_id, p_guest_id, v_name, v_title, v_artist, v_pos, 'waiting', now()
  ) returning id into v_id;

  return v_id;
end;
$$;

create or replace function public.mark_current(
  p_party_id uuid,
  p_item_id uuid,
  p_secret text
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_party public.parties%rowtype;
begin
  perform public.require_organizer(p_party_id, p_secret);

  select * into v_party from public.parties where id = p_party_id;
  if not found or public.party_is_closed(v_party) then
    raise exception 'party closed';
  end if;

  if not exists (
    select 1 from public.queue_items
    where id = p_item_id and party_id = p_party_id and status in ('waiting', 'current')
  ) then
    raise exception 'song not found';
  end if;

  update public.queue_items
    set status = 'waiting'
    where party_id = p_party_id and status = 'current' and id <> p_item_id;

  update public.queue_items
    set status = 'current',
        current_at = coalesce(current_at, now())
    where id = p_item_id;

  update public.parties
    set current_queue_item_id = p_item_id
    where id = p_party_id;
end;
$$;

create or replace function public.close_party(
  p_party_id uuid,
  p_secret text
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_party public.parties%rowtype;
begin
  perform public.require_organizer(p_party_id, p_secret);

  select * into v_party from public.parties where id = p_party_id;
  if not found then
    raise exception 'party not found';
  end if;
  if v_party.closed_at is not null then
    return;
  end if;

  update public.parties
    set closed_at = now()
    where id = p_party_id;
end;
$$;

drop function if exists public.get_party_by_code(text);

create function public.get_party_by_code(p_code text)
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
  v_party public.parties%rowtype;
begin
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

grant execute on function public.create_party(text, text, text) to anon, authenticated;
grant execute on function public.join_party(text, text, text, text) to anon, authenticated;
grant execute on function public.add_queue_item(uuid, uuid, text, text, text, text, text) to anon, authenticated;
grant execute on function public.mark_current(uuid, uuid, text) to anon, authenticated;
grant execute on function public.close_party(uuid, text) to anon, authenticated;
grant execute on function public.get_party_by_code(text) to anon, authenticated;
revoke all on function public.party_is_closed(public.parties) from public, anon, authenticated;
