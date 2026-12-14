-- Security tests for the VENDIGO schema. Run after the migrations and seed (see scripts/db_test.sh).
-- Any failed assertion raises an error and stops the run (psql -v ON_ERROR_STOP=1).
-- Two users act in turn: A (...a1) and B (...b1). The seed provides two demo vendors with no owner.

create schema t;
grant usage on schema t to anon, authenticated;

create function t.assert(ok boolean, label text) returns void
language plpgsql as $$
begin
  if ok is not true then raise exception 'FAILED: %', label; end if;
end
$$;

-- Runs a statement as the current role and demands that it is REFUSED. Only "refused" kinds of error
-- count (permission/row-level security, integrity rules, or our own raised messages), so a typo in a
-- test can never pass as a security check.
create function t.assert_fails(statement text, label text) returns void
language plpgsql as $$
begin
  begin
    execute statement;
  exception when others then
    if sqlstate in ('42501', '23505', '23514', '23503', '23502', 'P0001') then
      return;
    end if;
    raise exception 'FAILED (wrong kind of error % "%") for: %', sqlstate, sqlerrm, label;
  end;
  raise exception 'FAILED (should have been refused): %', label;
end
$$;
grant execute on all functions in schema t to anon, authenticated;

insert into auth.users (id) values
  ('00000000-0000-4000-8000-0000000000a1'),
  ('00000000-0000-4000-8000-0000000000b1');

-- ============================================================ user A
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000000a1', false);

insert into public.vendors (auth_user_id, phone_number, display_name, vendor_category)
values ('00000000-0000-4000-8000-0000000000a1', '+911111111111', 'A Cart', 'Fruits');

select t.assert((select count(*) from public.vendors) = 1, 'A sees only their own vendor row (demo vendors are private too)');

select t.assert_fails($q$ insert into public.vendors (auth_user_id, display_name)
  values ('00000000-0000-4000-8000-0000000000b1', 'Impostor') $q$, 'A cannot create a vendor owned by B');
select t.assert_fails($q$ insert into public.vendors (auth_user_id, display_name, is_demo)
  values ('00000000-0000-4000-8000-0000000000a2', 'Fake demo', true) $q$, 'a client cannot set is_demo');
select t.assert_fails($q$ update public.vendors set identity_verification_status = 'verified' $q$, 'a client cannot verify themselves');
select t.assert_fails($q$ update public.vendors set profile_status = 'approved' $q$, 'a client cannot approve their own profile');
select t.assert_fails($q$ update public.vendors set auth_user_id = '00000000-0000-4000-8000-0000000000b1' $q$, 'a client cannot hand their vendor to someone else');

with u as (
  update public.vendors set is_live = true, latitude = 17.4, longitude = 78.3 returning 1
) select t.assert((select count(*) from u) = 1, 'A can go live');
select t.assert_fails($q$ update public.vendors set latitude = 999 $q$, 'latitude must be a real latitude');

insert into public.localities (name) values ('Test Area');
insert into public.products (name, category) values ('Test Product', 'Fruits');
select t.assert_fails($q$ insert into public.products (name) values ('test product') $q$, 'product names are unique ignoring case');

insert into public.inventory (vendor_id, product_id, quantity_value, quantity_unit, indicative_price_inr)
select v.id, p.id, 5, 'kg', 20
from public.vendors v, public.products p
where v.auth_user_id = '00000000-0000-4000-8000-0000000000a1' and p.name = 'Test Product';
select t.assert((select count(*) from public.inventory) = 1, 'A sees their inventory');
select t.assert_fails($q$ insert into public.inventory (vendor_id, product_id, quantity_value, quantity_unit)
  select '00000000-0000-4000-8000-000000000201', id, 1, 'kg' from public.products limit 1 $q$, 'A cannot add stock to a demo vendor');
select t.assert_fails($q$ insert into public.inventory (vendor_id, product_id, quantity_value, quantity_unit)
  select v.id, p.id, -1, 'kg' from public.vendors v, public.products p limit 1 $q$, 'negative quantities are refused');

insert into public.notifications (vendor_id, message)
select id, 'Hello A' from public.vendors where auth_user_id = '00000000-0000-4000-8000-0000000000a1';
select t.assert_fails($q$ insert into public.notifications (vendor_id, message)
  values ('00000000-0000-4000-8000-000000000201', 'spam') $q$, 'A cannot write into another vendor''s inbox');
select t.assert_fails($q$ insert into public.stop_requests (requester_vendor_id, target_vendor_id, target_name)
  values (gen_random_uuid(), gen_random_uuid(), 'x') $q$, 'stop requests cannot be inserted directly');
select t.assert_fails($q$ select public.create_stop_request(id) from public.vendors
  where auth_user_id = '00000000-0000-4000-8000-0000000000a1' $q$, 'a vendor cannot request a stop from their own cart');

-- ============================================================ user B
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000000b1', false);

select t.assert((select count(*) from public.vendors) = 0, 'B cannot see A''s vendor row');
select t.assert((select count(*) from public.inventory) = 0, 'B cannot see A''s inventory');
select t.assert((select count(*) from public.notifications) = 0, 'B cannot see A''s notifications');
select t.assert_fails($q$ select public.create_stop_request('00000000-0000-4000-8000-000000000201') $q$,
  'a user with no vendor profile cannot request a stop');

insert into public.vendors (auth_user_id, phone_number, display_name)
values ('00000000-0000-4000-8000-0000000000b1', '+912222222222', 'B Cart');

-- the public marketplace view
select t.assert((select count(*) from public.vendors_public) = 4, 'B sees every vendor in the public view (2 demo + A + B)');
select t.assert((select count(*) from information_schema.columns
  where table_schema = 'public' and table_name = 'vendors_public'
    and column_name in ('phone_number', 'auth_user_id', 'profile_status', 'identity_verification_status', 'licence_status')) = 0,
  'the public view exposes no private columns');
select t.assert((select products from public.vendors_public where display_name = 'A Cart') = 'Test Product',
  'the public view lists a vendor''s products');
select t.assert((select is_live from public.vendors_public where display_name = 'A Cart'), 'the public view shows A is live');

-- B cannot change A's data
with u as (update public.vendors set display_name = 'Hacked' where display_name = 'A Cart' returning 1)
select t.assert((select count(*) from u) = 0, 'B cannot rename A''s vendor');
with u as (update public.inventory set quantity_value = 999 returning 1)
select t.assert((select count(*) from u) = 0, 'B cannot change A''s stock');
with d as (delete from public.inventory returning 1)
select t.assert((select count(*) from d) = 0, 'B cannot delete A''s stock');

-- a real stop request from B to A (A is live)
select public.create_stop_request((select id from public.vendors_public where display_name = 'A Cart'));
select t.assert((select count(*) from public.stop_requests) = 1, 'B sees the stop request they sent');
select t.assert((select target_name from public.stop_requests) = 'A Cart', 'the request remembers the target''s name');
select t.assert((select count(*) from public.notifications where message = 'Stop request sent to A Cart.') = 1,
  'B is told the request was sent');
select t.assert((select count(*) from public.notifications where message like '%asked you to stop.') = 0,
  'B does not see the notification meant for A');

-- ============================================================ back to A
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000000a1', false);

select t.assert((select count(*) from public.notifications where message = 'B Cart asked you to stop.') = 1,
  'A is told B asked them to stop');
select t.assert((select count(*) from public.stop_requests) = 0, 'A does not see requests that other vendors sent');
update public.vendors set is_live = false;

-- ============================================================ B again: A is offline now
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000000b1', false);
select t.assert_fails($q$ select public.create_stop_request((select id from public.vendors_public where display_name = 'A Cart')) $q$,
  'an offline vendor cannot be asked to stop');

-- ============================================================ A clears their inbox
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000000a1', false);
with d as (delete from public.notifications returning 1)
select t.assert((select count(*) from d) = 2, 'A clears exactly their own two notifications');

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000000b1', false);
select t.assert((select count(*) from public.notifications) = 1, 'B''s notification survived A clearing theirs');

-- ============================================================ signed-out visitors
reset role;
set role anon;
select t.assert_fails($q$ select * from public.vendors $q$, 'anon cannot read vendors');
select t.assert_fails($q$ select * from public.vendors_public $q$, 'anon cannot read the public view');
select t.assert_fails($q$ select * from public.inventory $q$, 'anon cannot read inventory');
select t.assert_fails($q$ select * from public.notifications $q$, 'anon cannot read notifications');
select t.assert_fails($q$ select public.create_stop_request('00000000-0000-4000-8000-000000000201') $q$,
  'anon cannot call create_stop_request');

reset role;
select 'all database security tests passed' as result;
