-- Vamos Karaoke usage queries. Run in the Supabase SQL editor.
-- These read party, guest, and song rows. They do not include IP or location.

-- Parties created per day
select date_trunc('day', created_at) as day, count(*) as parties
from public.parties
group by 1
order by 1 desc;

-- Recent parties
select code, organizer_name, created_locale, created_at, closed_at
from public.parties
order by created_at desc
limit 50;

-- Guests per party
select parties.code, parties.organizer_name, count(guests.id) as guests
from public.parties
left join public.guests on guests.party_id = parties.id
group by parties.id
order by parties.created_at desc;

-- Songs queued, with singer and party
select parties.code, queue_items.display_name, queue_items.title, queue_items.artist,
       queue_items.status, queue_items.added_at, queue_items.current_at
from public.queue_items
join public.parties on parties.id = queue_items.party_id
order by queue_items.added_at desc
limit 100;

-- Most queued songs
select title, artist, count(*) as times_queued
from public.queue_items
group by title, artist
order by times_queued desc, title
limit 50;

-- Language used when creating or joining
select created_locale, count(*) as parties
from public.parties
group by created_locale;

select joined_locale, count(*) as guests
from public.guests
group by joined_locale;
