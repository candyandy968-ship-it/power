-- Synthetic local fixtures. Use only with the unlinked local Supabase stack.
insert into public.categories (id,name,slug,is_visible,sort_order) values
  ('10000000-0000-4000-8000-000000000001','Demo pizzas','demo-pizzas',true,1),
  ('10000000-0000-4000-8000-000000000002','Hidden demo','demo-hidden',false,2);
insert into public.products (id,category_id,name,slug,price,is_available) values
  ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001',
   'Demo Margherita','demo-margherita',1000,true),
  ('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000002',
   'Hidden demo pizza','hidden-demo-pizza',800,true),
  ('20000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000001',
   'Unavailable demo pizza','unavailable-demo-pizza',800,false);
insert into public.add_ons (id,name,price,group_name,is_active) values
  ('30000000-0000-4000-8000-000000000001','Demo cheese',100,'Demo extras',true),
  ('30000000-0000-4000-8000-000000000002','Retired demo cheese',100,'Demo extras',false);
insert into public.promo_codes (code,discount_type,discount_value,usage_limit)
values ('DEMO10','percent',10,1);
