begin;
select '1..1';

insert into auth.users (id,email) values
  ('c0000000-0000-4000-8000-000000000001','records-customer@example.test'),
  ('c0000000-0000-4000-8000-000000000002','records-other@example.test'),
  ('c0000000-0000-4000-8000-000000000003','records-manager@example.test'),
  ('c0000000-0000-4000-8000-000000000004','records-admin@example.test');
update public.profiles set role = 'manager' where email = 'records-manager@example.test';
update public.profiles set role = 'admin' where email = 'records-admin@example.test';

insert into public.orders (order_number,customer_name,source,payment,status,subtotal,discount,delivery_fee,tax,total,placed_at)
values
  ('PC-TEST-BOUNDARY','Demo','online','cod','delivered',1000,0,149,50,1199,
    date_trunc('day', now() at time zone 'Asia/Karachi') at time zone 'Asia/Karachi'),
  ('PC-TEST-BEFORE-BOUNDARY','Demo','online','cod','delivered',1000,0,149,50,1199,
    (date_trunc('day', now() at time zone 'Asia/Karachi') at time zone 'Asia/Karachi') - interval '1 second'),
  ('PC-TEST-CANCELLED','Demo','online','cod','cancelled',1000,0,149,50,1199,now());

set local role anon;
do $$
begin
  if (select delivery_fee from public.storefront_settings) <> 149 then
    raise exception 'Storefront defaults failed';
  end if;
  if has_column_privilege('anon','public.store_settings','pos_methods','select') then
    raise exception 'POS-only settings are public';
  end if;
  for attempt in 1..3 loop
    perform public.submit_contact('Synthetic Guest','DEMO@example.test','Demo subject','Synthetic contact message');
  end loop;
  begin
    perform public.submit_contact('Synthetic Guest','demo@example.test','Demo subject','Synthetic contact message');
    raise exception 'Contact sender limit bypass';
  exception when sqlstate 'PT429' then null;
  end;
  begin
    perform public.submit_contact('Synthetic Guest','invalid','Demo subject','Synthetic contact message');
    raise exception 'Invalid contact email accepted';
  exception when invalid_parameter_value then null;
  end;
  if has_table_privilege('anon','public.contact_messages','select') then
    raise exception 'Contact inbox is public';
  end if;
end
$$;

set local role authenticated;
set local request.jwt.claim.sub = 'c0000000-0000-4000-8000-000000000001';
do $$
declare primary_address public.saved_addresses;
declare secondary_address public.saved_addresses;
begin
  primary_address := public.add_saved_address('Home','Synthetic home');
  secondary_address := public.add_saved_address('Office','Synthetic office');
  if not primary_address.is_default or secondary_address.is_default then
    raise exception 'Address initialization failed';
  end if;
  perform public.set_default_address(secondary_address.id);
  if (select id from public.saved_addresses where is_default) <> secondary_address.id then
    raise exception 'Changing the default address failed';
  end if;
  perform set_config('pindi.other_address',primary_address.id::text,true);
  if exists (select 1 from public.contact_messages) then
    raise exception 'Customer can see contact messages';
  end if;
end
$$;
set local request.jwt.claim.sub = 'c0000000-0000-4000-8000-000000000002';
do $$
begin
  begin
    perform public.set_default_address(current_setting('pindi.other_address')::uuid);
    raise exception 'Changing another account''s default address succeeded';
  exception when invalid_parameter_value then null;
  end;
end
$$;

set local request.jwt.claim.sub = 'c0000000-0000-4000-8000-000000000003';
select public.reorder_categories(array[
  '10000000-0000-4000-8000-000000000002'::uuid, '10000000-0000-4000-8000-000000000001'::uuid
]) \gset
do $$
begin
  if (select sort_order from public.categories where slug = 'demo-hidden') <> 1 then
    raise exception 'Reorder failed';
  end if;
  begin
    perform public.analytics_revenue_trend(1);
    raise exception 'Manager accessed administrator reporting';
  exception when insufficient_privilege then null;
  end;
end
$$;

set local request.jwt.claim.sub = 'c0000000-0000-4000-8000-000000000004';
do $$
declare contact_id uuid;
declare report_day record;
declare settings public.store_settings;
begin
  select * into strict report_day from public.analytics_revenue_trend(1);
  if report_day.orders <> 1 or report_day.revenue <> 1199 or
      (select count(*) from public.report_orders(1)) <> 2 then
    raise exception 'Karachi date boundary or cancellation filter failed';
  end if;
  if (select count(*) from public.analytics_customer_growth()) <> 6 then
    raise exception 'Customer growth period failed';
  end if;
  perform public.analytics_category_sales(7);
  perform public.analytics_peak_hours(7);
  perform public.analytics_payment_split(7);
  perform public.analytics_top_products(7,5,'best');
  perform public.report_items(7);
  perform public.report_payments(7);
  perform public.report_taxes(7);

  select id into strict contact_id from public.contact_messages order by id limit 1;
  perform public.mark_contact_handled(contact_id);
  if (select handled_by from public.contact_messages where id = contact_id) <> auth.uid() then
    raise exception 'Inbox handling was not recorded';
  end if;

  settings := public.get_store_settings();
  settings := public.update_store_settings(settings.revision,false,true,array['cod'],array['cod'],199,0.03,'Demo hours');
  if settings.revision <> 2 or (select online_open from public.storefront_settings) then
    raise exception 'Settings did not publish';
  end if;
  begin
    perform public.update_store_settings(1,true,true,array['cod'],array['cod'],149,0.05,'Stale write');
    raise exception 'Stale settings update succeeded';
  exception when serialization_failure then null;
  end;
  begin
    perform public.place_order('Demo','03001234567','Synthetic address','cod','online',null,null,null,0,
      '[{"product_id":"20000000-0000-4000-8000-000000000001","qty":1,"addon_ids":[]}]');
    raise exception 'Maintenance closure did not block online checkout';
  exception when invalid_parameter_value then null;
  end;
end
$$;

select 'ok 1 - atomic records, business reporting, settings and contact inbox';
rollback;
