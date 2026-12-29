create or replace function public.hash_secret(secret text)
returns text
language sql
immutable
set search_path = public, extensions
as $$
  select encode(extensions.digest(secret, 'sha256'), 'hex');
$$;
