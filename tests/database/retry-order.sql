set role anon;
select order_number
from public.place_order(
  'QA Concurrent Guest', '03000000000', 'Synthetic address', 'cod', 'online',
  null, null, 'DEMO10', 0,
  '[{"product_id":"20000000-0000-4000-8000-000000000001","qty":1,"addon_ids":[]}]',
  '50000000-0000-4000-8000-000000000001'
);
