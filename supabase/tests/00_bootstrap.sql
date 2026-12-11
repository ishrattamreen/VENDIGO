-- Minimal stand-ins for what Supabase already provides, so the migrations can run on a plain
-- PostgreSQL in CI. NEVER run this against a real Supabase project (it already has all of this).

do $$
begin
  if not exists (select from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
end
$$;

create schema if not exists auth;
create table if not exists auth.users (id uuid primary key default gen_random_uuid());

-- Supabase reads the signed-in user's id from the request's JWT claims; the tests set it by hand.
create or replace function auth.uid() returns uuid
language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;

grant usage on schema public, auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;

-- Supabase hands its API roles broad default access to new public objects; the migrations then
-- take it away. Mirror that, so the tests prove the migrations really lock things down.
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
