-- Stop requests and notifications.
--
-- A stop request must notify the *other* vendor, but row-level security (rightly) stops one user
-- writing into another's notifications. So requests are created only through the
-- create_stop_request() function below, which runs with elevated rights, re-checks everything,
-- and writes the request plus both notifications in one transaction.

create table public.stop_requests (
  id                  uuid primary key default gen_random_uuid(),
  requester_vendor_id uuid not null references public.vendors (id) on delete cascade,
  target_vendor_id    uuid not null references public.vendors (id) on delete cascade,
  -- snapshot at request time: the requester cannot read other vendors' private rows
  target_name         text not null,
  target_area         text not null default '',
  created_at          timestamptz not null default now(),
  constraint stop_requests_not_self check (requester_vendor_id <> target_vendor_id)
);
create index stop_requests_requester_idx on public.stop_requests (requester_vendor_id, created_at desc);

create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  vendor_id  uuid not null references public.vendors (id) on delete cascade,
  message    text not null check (char_length(message) > 0),
  created_at timestamptz not null default now()
);
create index notifications_vendor_idx on public.notifications (vendor_id, created_at desc);

-- ---------------------------------------------------------------- privileges

revoke all on public.stop_requests, public.notifications from anon, authenticated;
grant select on public.stop_requests to authenticated;                 -- no direct insert: use the function
grant select, insert, delete on public.notifications to authenticated;

-- ---------------------------------------------------------------- row-level security

alter table public.stop_requests enable row level security;
alter table public.notifications enable row level security;

create policy "requesters read their stop requests" on public.stop_requests
  for select to authenticated using (
    exists (select 1 from public.vendors v
            where v.id = stop_requests.requester_vendor_id and v.auth_user_id = (select auth.uid())));

create policy "owners read their notifications" on public.notifications
  for select to authenticated using (
    exists (select 1 from public.vendors v
            where v.id = notifications.vendor_id and v.auth_user_id = (select auth.uid())));
create policy "owners add their own notifications" on public.notifications
  for insert to authenticated with check (
    exists (select 1 from public.vendors v
            where v.id = notifications.vendor_id and v.auth_user_id = (select auth.uid())));
create policy "owners clear their notifications" on public.notifications
  for delete to authenticated using (
    exists (select 1 from public.vendors v
            where v.id = notifications.vendor_id and v.auth_user_id = (select auth.uid())));

-- ---------------------------------------------------------------- create_stop_request()

create function public.create_stop_request(target_vendor_id uuid)
returns public.stop_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  requester   public.vendors;
  target      public.vendors;
  target_area text;
  created     public.stop_requests;
begin
  select * into requester from public.vendors where auth_user_id = (select auth.uid());
  if requester.id is null then
    raise exception 'Vendor profile not found';
  end if;

  select * into target from public.vendors where id = target_vendor_id;
  if target.id is null then
    raise exception 'Vendor not found';
  end if;
  if target.id = requester.id then
    raise exception 'You can''t request a stop from your own cart.';
  end if;
  if not target.is_live then
    raise exception 'That vendor is not live right now.';
  end if;

  select name into target_area from public.localities where id = target.locality_id;

  insert into public.stop_requests (requester_vendor_id, target_vendor_id, target_name, target_area)
  values (requester.id, target.id, target.display_name, coalesce(target_area, ''))
  returning * into created;

  insert into public.notifications (vendor_id, message) values
    (requester.id, format('Stop request sent to %s%s.', target.display_name,
                          case when target_area is null then '' else ' in ' || target_area end)),
    (target.id, format('%s asked you to stop.', requester.display_name));

  return created;
end;
$$;

revoke all on function public.create_stop_request(uuid) from public, anon;
grant execute on function public.create_stop_request(uuid) to authenticated;
