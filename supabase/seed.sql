-- Demo data from the original VENDIGO prototype. Safe to run repeatedly.
-- Demo vendors have no login (auth_user_id is null) and sample map coordinates.

insert into public.localities (id, name) values
  ('00000000-0000-4000-8000-000000000001', 'Madhapur'),
  ('00000000-0000-4000-8000-000000000002', 'Hitech City'),
  ('00000000-0000-4000-8000-000000000003', 'Kondapur'),
  ('00000000-0000-4000-8000-000000000004', 'Gachibowli'),
  ('00000000-0000-4000-8000-000000000005', 'Jubilee Hills')
on conflict do nothing;

insert into public.products (id, name, category) values
  ('00000000-0000-4000-8000-000000000101', 'Mangoes', 'Fruits'),
  ('00000000-0000-4000-8000-000000000102', 'Bananas', 'Fruits'),
  ('00000000-0000-4000-8000-000000000103', 'Apples', 'Fruits'),
  ('00000000-0000-4000-8000-000000000104', 'Samosa', 'Snacks'),
  ('00000000-0000-4000-8000-000000000105', 'Mirchi Bajji', 'Snacks')
on conflict do nothing;

insert into public.vendors
  (id, display_name, vendor_category, locality_id, is_live, latitude, longitude, is_demo)
values
  ('00000000-0000-4000-8000-000000000201', 'Lakshmi Fruit Corner', 'Fruits',
   '00000000-0000-4000-8000-000000000002', true, 17.443, 78.377, true),
  ('00000000-0000-4000-8000-000000000202', 'Street Snacks Hub', 'Snacks',
   '00000000-0000-4000-8000-000000000003', false, 17.461, 78.356, true)
on conflict do nothing;

insert into public.inventory (id, vendor_id, product_id, quantity_value, quantity_unit, indicative_price_inr) values
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000101', 20, 'kg', 120),
  ('00000000-0000-4000-8000-000000000302', '00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000102', 30, 'kg', 50),
  ('00000000-0000-4000-8000-000000000303', '00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000103', 15, 'kg', 150),
  ('00000000-0000-4000-8000-000000000304', '00000000-0000-4000-8000-000000000202', '00000000-0000-4000-8000-000000000104', 50, 'piece', 15),
  ('00000000-0000-4000-8000-000000000305', '00000000-0000-4000-8000-000000000202', '00000000-0000-4000-8000-000000000105', 40, 'piece', 10)
on conflict do nothing;
