-- VENDIGO core schema: localities, products, vendors, inventory + row-level security.
--
-- RECONSTRUCTED from the backend code (the original schema was not in the repo). If your
-- Supabase project already has these tables, compare before applying: see supabase/README.md.
--
-- Security model: the API calls Postgres with the signed-in user's JWT (anon key), so the
-- policies below are the real access control. Browsers can also reach PostgREST directly,
-- which is why sensitive columns are protected with column privileges, not just RLS.

-- ---------------------------------------------------------------- tables

create table public.localities (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(btrim(name)) >= 1),
  city       text not null default 'Hyderabad',
  created_at timestamptz not null default now()
);
create unique index localities_name_key on public.localities (lower(name));

create table public.products (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(btrim(name)) >= 1),
  category   text,
  created_at timestamptz not null default now()
);
create unique index products_name_key on public.products (lower(name));

create table public.vendors (
  id                           uuid primary key default gen_random_uuid(),
  -- null only for demo vendors (see seed.sql); real vendors always belong to a user
  auth_user_id                 uuid unique references auth.users (id) on delete cascade,
  phone_number                 text,
  display_name                 text not null check (char_length(btrim(display_name)) >= 2),
  vendor_category              text,
  locality_id                  uuid references public.localities (id) on delete set null,
  is_live                      boolean not null default false,
  -- sample coordinates only: the app does not collect real GPS
  latitude                     double precision check (latitude between -90 and 90),
  longitude                    double precision check (longitude between -180 and 180),
  profile_status               text not null default 'pending',
  identity_verification_status text not null default 'not_verified',
  licence_status               text not null default 'not_provided',
  is_demo                      boolean not null default false,
  created_at                   timestamptz not null default now(),
  updated_at                   timestamptz not null default now(),
  constraint vendors_owner_or_demo check (is_demo or auth_user_id is not null)
);

create table public.inventory (
  id                   uuid primary key default gen_random_uuid(),
  vendor_id            uuid not null references public.vendors (id) on delete cascade,
  product_id           uuid not null references public.products (id),
  quantity_value       numeric not null check (quantity_value >= 0),
  quantity_unit        text not null,
  indicative_price_inr numeric check (indicative_price_inr >= 0),
  availability_status  text not null default 'available',
  price_type           text not null default 'indicative',
  last_updated_at      timestamptz not null default now()
);
create index inventory_vendor_id_idx on public.inventory (vendor_id);

create function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger vendors_set_updated_at
  before update on public.vendors
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- privileges
-- Start from nothing, then grant only what the API needs.

revoke all on public.localities, public.products, public.vendors, public.inventory from anon, authenticated;

grant select, insert on public.localities to authenticated;
grant select, insert on public.products   to authenticated;

grant select on public.vendors to authenticated;
-- Verification statuses, is_demo and auth_user_id can never be changed by a client.
grant insert (auth_user_id, phone_number, display_name, vendor_category, locality_id)
  on public.vendors to authenticated;
grant update (display_name, vendor_category, locality_id, is_live, latitude, longitude)
  on public.vendors to authenticated;

grant select, insert, update, delete on public.inventory to authenticated;

-- ---------------------------------------------------------------- row-level security

alter table public.localities enable row level security;
alter table public.products   enable row level security;
alter table public.vendors    enable row level security;
alter table public.inventory  enable row level security;

create policy "signed-in users read localities" on public.localities
  for select to authenticated using (true);
create policy "signed-in users add localities" on public.localities
  for insert to authenticated with check (true);

create policy "signed-in users read products" on public.products
  for select to authenticated using (true);
create policy "signed-in users add products" on public.products
  for insert to authenticated with check (true);

-- A vendor row is private to its owner. Other vendors are exposed only through
-- vendors_public (below), which leaves out phone numbers and verification data.
create policy "owners read their vendor" on public.vendors
  for select to authenticated using (auth_user_id = (select auth.uid()));
create policy "owners create their vendor" on public.vendors
  for insert to authenticated with check (auth_user_id = (select auth.uid()));
create policy "owners update their vendor" on public.vendors
  for update to authenticated
  using (auth_user_id = (select auth.uid()))
  with check (auth_user_id = (select auth.uid()));

create policy "owners read their inventory" on public.inventory
  for select to authenticated using (
    exists (select 1 from public.vendors v
            where v.id = inventory.vendor_id and v.auth_user_id = (select auth.uid())));
create policy "owners add to their inventory" on public.inventory
  for insert to authenticated with check (
    exists (select 1 from public.vendors v
            where v.id = inventory.vendor_id and v.auth_user_id = (select auth.uid())));
create policy "owners update their inventory" on public.inventory
  for update to authenticated
  using (exists (select 1 from public.vendors v
                 where v.id = inventory.vendor_id and v.auth_user_id = (select auth.uid())))
  with check (exists (select 1 from public.vendors v
                      where v.id = inventory.vendor_id and v.auth_user_id = (select auth.uid())));
create policy "owners delete from their inventory" on public.inventory
  for delete to authenticated using (
    exists (select 1 from public.vendors v
            where v.id = inventory.vendor_id and v.auth_user_id = (select auth.uid())));

-- ---------------------------------------------------------------- public marketplace view
-- Runs with its owner's rights (security_invoker = false) so every signed-in user can browse
-- all vendors, but only through these safe columns.

create view public.vendors_public with (security_invoker = false) as
select
  v.id,
  v.display_name,
  v.vendor_category,
  l.name as locality,
  v.is_live,
  v.latitude,
  v.longitude,
  coalesce((
    select string_agg(p.name, ', ' order by i.last_updated_at desc)
    from public.inventory i
    join public.products p on p.id = i.product_id
    where i.vendor_id = v.id
  ), '') as products
from public.vendors v
left join public.localities l on l.id = v.locality_id;

revoke all on public.vendors_public from anon, authenticated;
grant select on public.vendors_public to authenticated;
