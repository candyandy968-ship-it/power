begin;
select '1..1';

insert into auth.users (id,email) values
  ('d0000000-0000-4000-8000-000000000001','kitchen-customer@example.test'),
  ('d0000000-0000-4000-8000-000000000002','kitchen-manager@example.test');
update public.profiles set role = 'manager' where email = 'kitchen-manager@example.test';

set local role authenticated;
set local request.jwt.claim.sub = 'd0000000-0000-4000-8000-000000000001';
do $$
declare placed text;
begin
  select order_number into strict placed from public.place_order(
    'Demo Customer','03001234567','Synthetic address','cod','online',null,null,null,0,
    '[{"product_id":"20000000-0000-4000-8000-000000000001","qty":1,"addon_ids":["30000000-0000-4000-8000-000000000001"]}]'
  );
  perform set_config('pindi.kitchen_number',placed,true);
  if exists (select 1 from public.kitchen_queue) then
    raise exception 'Customer can read the staff queue';
  end if;
  begin
    perform public.advance_kitchen_order(placed,'pending');
    raise exception 'Customer advanced an order';
  exception when insufficient_privilege then null;
  end;
end
$$;

set local request.jwt.claim.sub = 'd0000000-0000-4000-8000-000000000002';
do $$
declare row public.kitchen_queue;
declare placed text := current_setting('pindi.kitchen_number');
begin
  select * into strict row from public.kitchen_queue where order_number = placed;
  if to_jsonb(row) ?| array['phone','customer_name','address','transaction_id','total']
     or row.items->0->'add_ons'->>0 is distinct from 'Demo cheese' then
    raise exception 'Incorrect kitchen projection';
  end if;
  if public.advance_kitchen_order(placed,'pending') <> 'preparing'
     or public.advance_kitchen_order(placed,'preparing') <> 'baking'
     or public.advance_kitchen_order(placed,'baking') <> 'out_for_delivery' then
    raise exception 'Kitchen stages failed';
  end if;
  begin
    perform public.advance_kitchen_order(placed,'baking');
    raise exception 'Stale kitchen change succeeded';
  exception when serialization_failure then null;
  end;
  if exists (select 1 from public.kitchen_queue where order_number = placed) then
    raise exception 'Dispatched order remains in the kitchen';
  end if;
end
$$;

select 'ok 1 - staff-only kitchen queue, projection and guarded progression';
rollback;
