begin;
select '1..1';

insert into auth.users (id,email) values
  ('b0000000-0000-4000-8000-000000000001','order-owner@example.test'),
  ('b0000000-0000-4000-8000-000000000002','other-customer@example.test'),
  ('b0000000-0000-4000-8000-000000000003','order-manager@example.test'),
  ('b0000000-0000-4000-8000-000000000004','order-admin@example.test');
update public.profiles set role = 'manager' where email = 'order-manager@example.test';
update public.profiles set role = 'admin' where email = 'order-admin@example.test';

select set_config('pindi.demo_items',
  '[{"product_id":"20000000-0000-4000-8000-000000000001","qty":2,"addon_ids":["30000000-0000-4000-8000-000000000001"]}]',
  true) as demo_items \gset

create function pg_temp.reject_order_fixture() returns trigger
language plpgsql as $$
begin
  if current_setting('pindi.reject_order_item', true) = 'on' then
    raise sqlstate 'PZ001' using message = 'Synthetic failure while saving a line';
  end if;
  return new;
end
$$;
create trigger pindi_test_reject_order_item before insert on public.order_items
for each row execute function pg_temp.reject_order_fixture();

set local role anon;
do $$
declare result record;
begin
  if (select discount_value from public.validate_promo(' demo10 ')) is distinct from 10::numeric then
    raise exception 'Promo preview failed';
  end if;
  perform set_config('pindi.reject_order_item','on',true);
  begin
    perform public.place_order(
      'Demo Guest','03001234567','Synthetic address','cod','online','Private note',null,'DEMO10',0,
      current_setting('pindi.demo_items')::jsonb,'40000000-0000-4000-8000-000000000001');
    raise exception 'Synthetic write failure did not abort checkout';
  exception when sqlstate 'PZ001' then null;
  end;
  perform set_config('pindi.reject_order_item','off',true);
  if (select discount_value from public.validate_promo('DEMO10')) is distinct from 10::numeric then
    raise exception 'A failed item write consumed the promo';
  end if;
  select * into strict result from public.place_order(
    'Demo Guest','03001234567','Synthetic address','cod','online','Private note',null,'DEMO10',0,
    current_setting('pindi.demo_items')::jsonb,'40000000-0000-4000-8000-000000000001');
  if (result.subtotal,result.discount,result.delivery_fee,result.tax,result.total)
     is distinct from (2200::numeric,220::numeric,149::numeric,99::numeric,2228::numeric) then
    raise exception 'Unexpected server pricing: %',result;
  end if;
  perform set_config('pindi.guest_number',result.order_number,true);
  if public.track_order(result.order_number,'03001234568') is not null
     or public.track_order(result.order_number,null) is not null then
    raise exception 'Guest proof was skipped';
  end if;
  if public.track_order(result.order_number,'0300 1234567')->>'order_number'
     is distinct from result.order_number
     or public.track_order(result.order_number,'03001234567') ?| array['phone','address','notes','transaction_id','customer_id'] then
    raise exception 'Guest tracking proof or projection failed';
  end if;
  select * into strict result from public.place_order(
    'Demo Guest','03001234567','Synthetic address','cod','online','Private note',null,'demo10',0,
    current_setting('pindi.demo_items')::jsonb,'40000000-0000-4000-8000-000000000001');
  if result.order_number <> current_setting('pindi.guest_number') then
    raise exception 'A retry created a new order';
  end if;
  begin
    perform public.place_order(
      'Different Guest','03001234567','Synthetic address','cod','online','Private note',null,'demo10',0,
      current_setting('pindi.demo_items')::jsonb,'40000000-0000-4000-8000-000000000001');
    raise exception 'Mismatched retry succeeded';
  exception when unique_violation then null;
  end;
  begin
    perform public.place_order('Demo','03001234567','Synthetic address','cod','online',null,null,'demo10',0,
      current_setting('pindi.demo_items')::jsonb);
    raise exception 'Spent promo was accepted';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.place_order('Walk-in','','','cod','pos',null,null,null,0,
      current_setting('pindi.demo_items')::jsonb);
    raise exception 'Guest placed a POS order';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.place_order('Demo','03001234567','Synthetic address','jazzcash','online',null,null,null,0,
      current_setting('pindi.demo_items')::jsonb);
    raise exception 'Wallet order without reference was accepted';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.place_order('Demo','03001234567','Synthetic address','cod','online',null,null,null,0,
      replace(current_setting('pindi.demo_items'),'20000000-0000-4000-8000-000000000001',
        '20000000-0000-4000-8000-000000000002')::jsonb);
    raise exception 'Hidden category item was sold online';
  exception when invalid_parameter_value then null;
  end;
  for attempt in 1..13 loop
    perform public.track_order(result.order_number,'03001234568');
  end loop;
  if public.track_order(result.order_number,'03001234567') is not null then
    raise exception 'Guest tracking failure limit did not apply';
  end if;
end
$$;

set local role authenticated;
set local request.jwt.claim.sub = 'b0000000-0000-4000-8000-000000000001';
do $$
declare placed text;
begin
  select order_number into strict placed from public.place_order(
    'Demo Customer','03001234567','Synthetic address','cod','online',null,null,null,0,
    current_setting('pindi.demo_items')::jsonb);
  perform set_config('pindi.customer_number',placed,true);
  if public.track_order(placed)->>'order_number' is distinct from placed
     or (select count(*) from public.order_items) <> 1
     or (select price from public.order_items) <> 1100 then
    raise exception 'Owner tracking or line snapshot failed';
  end if;
  begin
    perform public.update_order_status(placed,'preparing');
    raise exception 'Customer changed order status';
  exception when insufficient_privilege then null;
  end;
end
$$;

set local request.jwt.claim.sub = 'b0000000-0000-4000-8000-000000000002';
do $$
begin
  if exists (select 1 from public.orders) or exists (select 1 from public.order_items)
     or public.track_order(current_setting('pindi.customer_number'),'03001234567') is not null then
    raise exception 'Customer read another customer''s order';
  end if;
end
$$;

set local request.jwt.claim.sub = 'b0000000-0000-4000-8000-000000000003';
do $$
begin
  begin
    perform public.update_order_status(current_setting('pindi.customer_number'),'delivered');
    raise exception 'Invalid status transition succeeded';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.place_order('Walk-in','','','cod','pos',null,null,null,10,
      current_setting('pindi.demo_items')::jsonb);
    raise exception 'Manager applied a manual discount';
  exception when insufficient_privilege then null;
  end;
  perform public.update_order_status(current_setting('pindi.customer_number'),'preparing');
  perform public.update_order_status(current_setting('pindi.customer_number'),'preparing');
  begin
    perform public.update_order_status(current_setting('pindi.customer_number'),'cancelled');
    raise exception 'Manager cancelled an order';
  exception when invalid_parameter_value then null;
  end;
end
$$;

set local request.jwt.claim.sub = 'b0000000-0000-4000-8000-000000000004';
do $$
declare result record;
begin
  select * into strict result from public.place_order('Walk-in','','','jazzcash','pos',null,null,null,10,
    current_setting('pindi.demo_items')::jsonb);
  if (result.discount,result.delivery_fee,result.tax,result.total)
     is distinct from (220::numeric,0::numeric,0::numeric,1980::numeric) then
    raise exception 'Unexpected POS pricing: %',result;
  end if;
  perform public.update_order_status(current_setting('pindi.customer_number'),'cancelled');
  if (select usage_count from public.promo_codes where code = 'DEMO10') <> 1 then
    raise exception 'Promo usage count changed twice';
  end if;
end
$$;

set local request.jwt.claim.sub = 'b0000000-0000-4000-8000-000000000001';
do $$
begin
  if (select count(*) from public.notifications) <> 2 then
    raise exception 'Notifications were missed or duplicated';
  end if;
end
$$;
select 'ok 1 - authoritative pricing, proof, retries, actor boundaries and status events';
rollback;
