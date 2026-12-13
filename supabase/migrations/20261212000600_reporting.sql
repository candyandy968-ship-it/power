-- Legacy p_days contract: rolling business dates including today, up to 366.
-- Cancelled orders are shown in the order list and excluded from aggregates.
create function pindi_private.report_bounds(p_days int, out starts_at timestamptz, out ends_at timestamptz)
language plpgsql stable security invoker set search_path = ''
as $$
declare today date := (statement_timestamp() at time zone 'Asia/Karachi')::date;
begin
  if pindi_private.actor_role() not in ('admin','developer') then
    raise exception 'PC: Reporting requires administrator access.' using errcode = '42501';
  end if;
  if p_days is null or p_days not between 1 and 366 then
    raise exception 'PC: Report range must be between 1 and 366 days.' using errcode = '22023';
  end if;
  starts_at := (today - (p_days - 1))::timestamp at time zone 'Asia/Karachi';
  ends_at := (today + 1)::timestamp at time zone 'Asia/Karachi';
end
$$;

create function pindi_private.orders_in_range(p_days int, p_include_cancelled boolean default false)
returns setof public.orders language sql stable security invoker set search_path = ''
as $$
  select o.* from pindi_private.report_bounds(p_days) b
  join public.orders o on o.placed_at >= b.starts_at and o.placed_at < b.ends_at
  where p_include_cancelled or o.status <> 'cancelled'
$$;

-- Keep permission checks in this helper even though pindi_private isn't an API schema.
revoke all on function pindi_private.report_bounds(int), pindi_private.orders_in_range(int,boolean)
from public, anon, authenticated;
grant execute on function pindi_private.report_bounds(int), pindi_private.orders_in_range(int,boolean)
to authenticated;

create function public.analytics_revenue_trend(p_days int)
returns table (day date, revenue numeric, orders bigint)
language sql stable security invoker set search_path = ''
as $$
  with dates as (
    select d::date as day from pindi_private.report_bounds(p_days) b
    cross join lateral generate_series(
      b.starts_at at time zone 'Asia/Karachi',
      (b.ends_at at time zone 'Asia/Karachi') - interval '1 day',
      interval '1 day'
    ) d
  ), sold as (
    select (placed_at at time zone 'Asia/Karachi')::date as day, sum(total) as revenue, count(*) as orders
    from pindi_private.orders_in_range(p_days) group by 1
  )
  select dates.day, coalesce(sold.revenue,0), coalesce(sold.orders,0)
  from dates left join sold on sold.day = dates.day order by dates.day
$$;

create function public.analytics_category_sales(p_days int)
returns table (name text, value numeric)
language sql stable security invoker set search_path = ''
as $$
  select coalesce(c.name,'Uncategorized'), sum(i.price * i.qty)
  from pindi_private.orders_in_range(p_days) o join public.order_items i on i.order_id = o.id
  left join public.products p on p.id = i.product_id left join public.categories c on c.id = p.category_id
  group by 1 order by 2 desc, 1
$$;

create function public.analytics_peak_hours(p_days int)
returns table (hour text, orders bigint)
language sql stable security invoker set search_path = ''
as $$
  select to_char(placed_at at time zone 'Asia/Karachi','HH24:00'), count(*)
  from pindi_private.orders_in_range(p_days) group by 1 order by 1
$$;

create function public.analytics_customer_growth()
returns table (month text, "newCustomers" bigint, "returning" bigint)
language plpgsql stable security invoker set search_path = ''
as $$
begin
  perform pindi_private.report_bounds(1);
  return query
  with months as (
    select date_trunc('month', statement_timestamp() at time zone 'Asia/Karachi')
      - n * interval '1 month' as first_day
    from generate_series(0,5) n
  ), first_orders as (
    select o.customer_id, min(o.placed_at) as first_order from public.orders o
    where o.customer_id is not null and o.status <> 'cancelled' group by o.customer_id
  )
  select to_char(m.first_day,'Mon'),
    (select count(*) from public.profiles p where p.role = 'customer'
     and p.created_at >= m.first_day at time zone 'Asia/Karachi'
     and p.created_at < (m.first_day + interval '1 month') at time zone 'Asia/Karachi'),
    (select count(distinct o.customer_id) from public.orders o join first_orders f on f.customer_id = o.customer_id
     where o.status <> 'cancelled' and f.first_order < m.first_day at time zone 'Asia/Karachi'
       and o.placed_at >= m.first_day at time zone 'Asia/Karachi'
       and o.placed_at < (m.first_day + interval '1 month') at time zone 'Asia/Karachi')
  from months m order by m.first_day;
end
$$;

create function public.analytics_payment_split(p_days int)
returns table (name text, value bigint)
language sql stable security invoker set search_path = ''
as $$
  select case payment when 'cod' then 'Cash / COD' when 'easypaisa' then 'EasyPaisa' else 'JazzCash' end,
         count(*)
  from pindi_private.orders_in_range(p_days) group by payment order by 2 desc, 1
$$;

create function public.analytics_top_products(p_days int, p_limit int, p_direction text)
returns table (name text, sold bigint)
language plpgsql stable security invoker set search_path = ''
as $$
begin
  if p_limit is null or p_limit not between 1 and 100 or coalesce(p_direction,'') not in ('best','slow') then
    raise exception 'PC: Invalid product ranking.' using errcode = '22023';
  end if;
  return query
    select i.name, sum(i.qty) from pindi_private.orders_in_range(p_days) o
    join public.order_items i on i.order_id = o.id
    group by i.name
    order by case when p_direction = 'best' then -sum(i.qty) else sum(i.qty) end, i.name limit p_limit;
end
$$;

create function public.report_orders(p_days int)
returns table (order_id text, created_at timestamptz, status text, total numeric, payment_method text)
language sql stable security invoker set search_path = ''
as $$
  select o.order_number,o.placed_at,o.status,o.total,o.payment from pindi_private.orders_in_range(p_days,true) o
  order by o.placed_at desc, o.id
$$;

create function public.report_items(p_days int)
returns table (product_name text, quantity_sold bigint, revenue numeric)
language sql stable security invoker set search_path = ''
as $$
  select i.name,sum(i.qty),sum(i.price*i.qty) from pindi_private.orders_in_range(p_days) o
  join public.order_items i on i.order_id = o.id group by i.name order by 3 desc, i.name
$$;

create function public.report_payments(p_days int)
returns table (payment_method text, orders bigint, total numeric)
language sql stable security invoker set search_path = ''
as $$
  select o.payment,count(*),sum(o.total) from pindi_private.orders_in_range(p_days) o group by o.payment order by 3 desc
$$;

create function public.report_taxes(p_days int)
returns table (day date, tax_collected numeric, taxable_revenue numeric)
language sql stable security invoker set search_path = ''
as $$
  select (o.placed_at at time zone 'Asia/Karachi')::date, sum(o.tax), sum(o.subtotal-o.discount)
  from pindi_private.orders_in_range(p_days) o
  where o.source = 'online' and o.tax is not null and o.subtotal is not null and o.discount is not null
  group by 1 order by 1
$$;

revoke all on function public.analytics_revenue_trend(int), public.analytics_category_sales(int),
  public.analytics_peak_hours(int), public.analytics_customer_growth(), public.analytics_payment_split(int),
  public.analytics_top_products(int,int,text), public.report_orders(int), public.report_items(int),
  public.report_payments(int), public.report_taxes(int) from public, anon, authenticated;
grant execute on function public.analytics_revenue_trend(int), public.analytics_category_sales(int),
  public.analytics_peak_hours(int), public.analytics_customer_growth(), public.analytics_payment_split(int),
  public.analytics_top_products(int,int,text), public.report_orders(int), public.report_items(int),
  public.report_payments(int), public.report_taxes(int) to authenticated;

-- Derive report authors from a trusted current profile, preserving the legacy
-- insert projection that supplies created_by_name.
create function pindi_private.stamp_report_author() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  select coalesce(nullif(name,''), 'Staff') into new.created_by_name
  from public.profiles where id = auth.uid();
  new.created_by_name := coalesce(new.created_by_name, 'Staff');
  return new;
end
$$;
revoke all on function pindi_private.stamp_report_author() from public, anon, authenticated;
create trigger pindi_stamp_report_author before insert on public.reports
for each row execute function pindi_private.stamp_report_author();
