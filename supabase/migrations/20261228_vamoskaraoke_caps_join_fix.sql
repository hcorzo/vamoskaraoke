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

grant execute on function public.join_party(text, text, text, text) to anon, authenticated;
