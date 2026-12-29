create extension if not exists pgcrypto;

create table public.parties (
  id uuid primary key default gen_random_uuid(),
  code char(6) not null unique,
  organizer_secret_hash text not null,
  current_queue_item_id uuid null,
  created_at timestamptz not null default now()
);

create table public.guests (
  id uuid primary key default gen_random_uuid(),
  party_id uuid not null references public.parties(id) on delete cascade,
  display_name text not null,
  joined_at timestamptz not null default now()
);

create table public.queue_items (
  id uuid primary key default gen_random_uuid(),
  party_id uuid not null references public.parties(id) on delete cascade,
  guest_id uuid not null references public.guests(id) on delete cascade,
  display_name text not null,
  title text not null,
  artist text not null default '',
  position integer not null,
  status text not null check (status in ('waiting', 'current', 'done'))
);

alter table public.parties enable row level security;
alter table public.guests enable row level security;
alter table public.queue_items enable row level security;

create policy "guests read queue" on public.queue_items
  for select using (true);

create policy "guests read parties public fields" on public.parties
  for select using (true);

revoke all on public.parties from anon, authenticated;
grant select (id, code, current_queue_item_id, created_at) on public.parties to anon, authenticated;
grant select on public.queue_items to anon, authenticated;
grant select on public.guests to anon, authenticated;

create or replace function public.hash_secret(secret text)
returns text
language sql
immutable
set search_path = public, extensions
as $$
  select encode(extensions.digest(secret, 'sha256'), 'hex');
$$;

create or replace function public.require_organizer(p_party_id uuid, p_secret text)
returns void
language plpgsql
security definer
as $$
begin
  if not exists (
    select 1 from public.parties
    where id = p_party_id
      and organizer_secret_hash = public.hash_secret(p_secret)
  ) then
    raise exception 'organizer secret rejected';
  end if;
end;
$$;

create or replace function public.create_party(p_display_name text)
returns table (party_id uuid, code text, guest_id uuid, organizer_secret text)
language plpgsql
security definer
as $$
declare
  v_name text := trim(p_display_name);
  v_code text;
  v_secret text := gen_random_uuid()::text;
  v_party uuid;
  v_guest uuid;
  v_attempt int := 0;
begin
  if v_name is null or v_name = '' then
    raise exception 'display name required';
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

create or replace function public.join_party(p_code text, p_display_name text)
returns table (party_id uuid, code text, guest_id uuid)
language plpgsql
security definer
as $$
declare
  v_name text := trim(p_display_name);
  v_code text := trim(p_code);
  v_party public.parties%rowtype;
  v_guest uuid;
begin
  if v_name is null or v_name = '' then
    raise exception 'display name required';
  end if;

  select * into v_party from public.parties where parties.code = v_code;
  if not found then
    raise exception 'party not found';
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
  p_artist text
)
returns uuid
language plpgsql
security definer
as $$
declare
  v_title text := trim(p_title);
  v_pos int;
  v_id uuid;
begin
  if v_title is null or v_title = '' then
    raise exception 'song title required';
  end if;

  if not exists (
    select 1 from public.guests
    where id = p_guest_id and party_id = p_party_id
  ) then
    raise exception 'guest not in party';
  end if;

  select coalesce(max(position), 0) + 1 into v_pos
  from public.queue_items
  where party_id = p_party_id;

  insert into public.queue_items (
    party_id, guest_id, display_name, title, artist, position, status
  ) values (
    p_party_id, p_guest_id, trim(p_display_name), v_title, coalesce(trim(p_artist), ''), v_pos, 'waiting'
  ) returning id into v_id;

  return v_id;
end;
$$;

create or replace function public.move_queue_item(
  p_party_id uuid,
  p_item_id uuid,
  p_direction text,
  p_secret text
)
returns void
language plpgsql
security definer
as $$
declare
  v_item public.queue_items%rowtype;
  v_swap public.queue_items%rowtype;
begin
  perform public.require_organizer(p_party_id, p_secret);

  select * into v_item from public.queue_items
  where id = p_item_id and party_id = p_party_id and status = 'waiting';
  if not found then
    raise exception 'waiting song not found';
  end if;

  if p_direction = 'up' then
    select * into v_swap from public.queue_items
    where party_id = p_party_id and status = 'waiting' and position < v_item.position
    order by position desc limit 1;
  elsif p_direction = 'down' then
    select * into v_swap from public.queue_items
    where party_id = p_party_id and status = 'waiting' and position > v_item.position
    order by position asc limit 1;
  else
    raise exception 'direction must be up or down';
  end if;

  if not found then
    return;
  end if;

  update public.queue_items set position = v_swap.position where id = v_item.id;
  update public.queue_items set position = v_item.position where id = v_swap.id;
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
as $$
begin
  perform public.require_organizer(p_party_id, p_secret);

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
    set status = 'current'
    where id = p_item_id;

  update public.parties
    set current_queue_item_id = p_item_id
    where id = p_party_id;
end;
$$;

create or replace function public.mark_done(
  p_party_id uuid,
  p_secret text
)
returns void
language plpgsql
security definer
as $$
declare
  v_next uuid;
begin
  perform public.require_organizer(p_party_id, p_secret);

  update public.queue_items
    set status = 'done'
    where party_id = p_party_id and status = 'current';

  select id into v_next
  from public.queue_items
  where party_id = p_party_id and status = 'waiting'
  order by position asc
  limit 1;

  if v_next is null then
    update public.parties set current_queue_item_id = null where id = p_party_id;
  else
    update public.queue_items set status = 'current' where id = v_next;
    update public.parties set current_queue_item_id = v_next where id = p_party_id;
  end if;
end;
$$;

grant execute on function public.create_party(text) to anon, authenticated;
grant execute on function public.join_party(text, text) to anon, authenticated;
grant execute on function public.add_queue_item(uuid, uuid, text, text, text) to anon, authenticated;
grant execute on function public.move_queue_item(uuid, uuid, text, text) to anon, authenticated;
grant execute on function public.mark_current(uuid, uuid, text) to anon, authenticated;
grant execute on function public.mark_done(uuid, text) to anon, authenticated;

alter publication supabase_realtime add table public.queue_items;
alter publication supabase_realtime add table public.parties;
