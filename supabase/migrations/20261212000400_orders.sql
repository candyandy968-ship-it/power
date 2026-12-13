create table pindi_private.order_attempts (
  retry_key uuid primary key,
  actor_id uuid,
  payload_hash bytea not null,
  order_id uuid not null unique references public.orders(id) on delete cascade
);

create table pindi_private.guest_tracking_limits (
  order_id uuid primary key references public.orders(id) on delete cascade,
  window_started timestamptz not null,
  attempts integer not null check (attempts between 1 and 12)
);

create function public.validate_promo(p_code text)
returns table (code text, discount_type text, discount_value numeric)
language sql stable security definer set search_path = ''
as $$
  select p.code, p.discount_type, p.discount_value
  from public.promo_codes p
  where upper(trim(p.code)) = upper(trim(p_code)) and p.active
    and (p.expires_at is null or p.expires_at > now())
    and (p.usage_limit is null or p.usage_count < p.usage_limit)
$$;
revoke all on function public.validate_promo(text) from public, anon, authenticated;
grant execute on function public.validate_promo(text) to anon, authenticated;

create function public.place_order(
  p_customer_name text, p_phone text, p_address text, p_payment text, p_source text,
  p_notes text, p_transaction_id text, p_promo_code text, p_manual_discount_percent numeric,
  p_items jsonb, p_retry_key uuid default null
)
returns table (order_number text, subtotal numeric, discount numeric, delivery_fee numeric, tax numeric, total numeric)
language plpgsql security definer set search_path = ''
as $$
declare
  actor_id uuid := auth.uid();
  actor text := pindi_private.actor_role();
  customer_name text := trim(coalesce(p_customer_name,''));
  phone text := nullif(trim(p_phone),'');
  address text := nullif(trim(p_address),'');
  notes text := nullif(trim(p_notes),'');
  transaction_id text := nullif(trim(p_transaction_id),'');
  promo_code text := nullif(upper(trim(p_promo_code)),'');
  manual_discount numeric := coalesce(p_manual_discount_percent,0);
  settings public.store_settings;
  promo public.promo_codes;
  placed public.orders;
  attempt pindi_private.order_attempts;
  payload_hash bytea;
  line jsonb;
  normalized_items jsonb := '[]';
  product public.products;
  addon_ids uuid[];
  addon_count integer;
  quantity integer;
  line_subtotal numeric;
  addon_snapshot jsonb;
  items_snapshot jsonb := '[]';
  amount_subtotal numeric := 0;
  amount_discount numeric := 0;
  amount_delivery numeric := 0;
  amount_tax numeric := 0;
begin
  if coalesce(p_source,'') not in ('online','pos')
     or coalesce(p_payment,'') not in ('cod','easypaisa','jazzcash')
     or length(customer_name) not between 1 and 120
     or length(phone) > 30 or length(address) > 500 or length(notes) > 1000
     or length(transaction_id) > 120 or length(promo_code) > 64 then
    raise exception 'PC: Check your order details.' using errcode = '22023';
  end if;
  if p_source = 'online'
    and (phone is null or phone !~ '^[+0-9() -]+$'
         or length(regexp_replace(phone,'[^0-9]','','g')) not between 9 and 15
         or address is null or (p_payment <> 'cod' and transaction_id is null)) then
    raise exception 'PC: Enter a valid phone, delivery address and payment reference if required.' using errcode = '22023';
  end if;
  if p_source = 'pos' and actor not in ('manager','admin','developer') then
    raise exception 'PC: Staff permissions are required for POS.' using errcode = '42501';
  end if;
  if manual_discount <> 0 and
      (p_source <> 'pos' or actor not in ('admin','developer') or manual_discount <> 10) then
    raise exception 'PC: This manual discount is not available.' using errcode = '42501';
  end if;
  if p_source = 'pos' and promo_code is not null then
    raise exception 'PC: Promo codes are only available for online orders.' using errcode = '22023';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or octet_length(p_items::text) > 30000 then
    raise exception 'PC: Choose between 1 and 40 order lines.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_items) not between 1 and 40 then
    raise exception 'PC: Choose between 1 and 40 order lines.' using errcode = '22023';
  end if;
  for line in select value from jsonb_array_elements(p_items) loop
    if coalesce(line->>'qty','') !~ '^[1-9][0-9]?$'
       or coalesce(line->>'product_id','') !~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
       or coalesce(jsonb_typeof(line->'addon_ids'),'') <> 'array' then
      raise exception 'PC: An order line is invalid.' using errcode = '22023';
    end if;
    if jsonb_array_length(line->'addon_ids') > 15 or exists (
      select 1 from jsonb_array_elements_text(line->'addon_ids') a(id)
      where id is null or id !~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
    ) then
      raise exception 'PC: Check the selected add-ons.' using errcode = '22023';
    end if;
    select array(select distinct id::uuid from jsonb_array_elements_text(line->'addon_ids') a(id)
                 order by id::uuid) into addon_ids;
    if cardinality(addon_ids) <> jsonb_array_length(line->'addon_ids') then
      raise exception 'PC: An add-on can only be selected once per line.' using errcode = '22023';
    end if;
    normalized_items := normalized_items || jsonb_build_array(jsonb_build_object(
      'product_id', (line->>'product_id')::uuid, 'qty', (line->>'qty')::integer, 'addon_ids', addon_ids));
  end loop;

  if p_retry_key is not null then
    if p_retry_key::text !~ '-4[0-9a-f]{3}-[89ab]' then
      raise exception 'PC: Invalid order retry key.' using errcode = '22023';
    end if;
    payload_hash := sha256(convert_to(jsonb_build_array(
      customer_name, phone, address, p_payment, p_source, notes,
      transaction_id, promo_code, trim_scale(manual_discount), normalized_items)::text, 'UTF8'));
    perform pg_advisory_xact_lock(hashtextextended(p_retry_key::text, 392551));
    select * into attempt from pindi_private.order_attempts a where a.retry_key = p_retry_key;
    if found then
      if attempt.actor_id is distinct from actor_id or attempt.payload_hash <> payload_hash then
        raise exception 'PC: This order retry key was already used.' using errcode = '23505';
      end if;
      return query select o.order_number,o.subtotal,o.discount,o.delivery_fee,o.tax,o.total
        from public.orders o where o.id = attempt.order_id;
      return;
    end if;
  end if;

  select * into strict settings from public.store_settings where id = 1 for share;
  if (p_source = 'online' and not settings.online_open) or (p_source = 'pos' and not settings.pos_open) then
    raise exception 'PC: Ordering is currently closed.' using errcode = '22023';
  end if;
  if (p_source = 'online' and not (p_payment = any(settings.online_methods)))
     or (p_source = 'pos' and not (p_payment = any(settings.pos_methods))) then
    raise exception 'PC: This payment method is currently unavailable.' using errcode = '22023';
  end if;

  for line in select value from jsonb_array_elements(normalized_items) loop
    quantity := (line->>'qty')::integer;
    select p.* into product
      from public.products p join public.categories c on c.id = p.category_id
      where p.id = (line->>'product_id')::uuid and p.is_available
        and (p_source = 'pos' or c.is_visible)
      for share of p,c;
    if not found then
      raise exception 'PC: An item is no longer available.' using errcode = '22023';
    end if;
    select count(*), product.price + coalesce(sum(a.price),0),
           coalesce(jsonb_agg(jsonb_build_object('id',a.id,'name',a.name,'price',a.price) order by a.id),'[]')
      into addon_count, line_subtotal, addon_snapshot
      from (
        select id,name,price from public.add_ons
        where is_active and id in (
          select value::uuid from jsonb_array_elements_text(line->'addon_ids')
        ) order by id for share
      ) a;
    if addon_count <> jsonb_array_length(line->'addon_ids') then
      raise exception 'PC: An add-on is no longer available.' using errcode = '22023';
    end if;
    amount_subtotal := amount_subtotal + line_subtotal * quantity;
    items_snapshot := items_snapshot || jsonb_build_array(jsonb_build_object(
      'product_id',product.id,'name',product.name,'qty',quantity,'price',line_subtotal,'addons',addon_snapshot));
  end loop;

  if promo_code is not null then
    update public.promo_codes p set usage_count = p.usage_count + 1
    where upper(trim(p.code)) = promo_code and p.active
      and (p.expires_at is null or p.expires_at > now())
      and (p.usage_limit is null or p.usage_count < p.usage_limit)
    returning p.* into promo;
    if not found then
      raise exception 'PC: That promo code is invalid or has expired.' using errcode = '22023';
    end if;
    amount_discount := least(amount_subtotal, round(case promo.discount_type
      when 'percent' then amount_subtotal * promo.discount_value / 100 else promo.discount_value end));
  elsif manual_discount > 0 then
    amount_discount := least(amount_subtotal, round(amount_subtotal * manual_discount / 100));
  end if;
  if p_source = 'online' and amount_subtotal > 0 then
    amount_delivery := settings.delivery_fee;
    amount_tax := round((amount_subtotal - amount_discount) * settings.tax_rate);
  end if;

  insert into public.orders (
    order_number, customer_id, customer_name, phone, address, notes, transaction_id,
    promo_code, source, payment, subtotal, discount, delivery_fee, tax, total
  ) values (
    'PC-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,24)),
    case when p_source = 'online' then actor_id end, customer_name, phone, address, notes,
    case when p_payment <> 'cod' then transaction_id end, promo.code, p_source, p_payment,
    amount_subtotal, amount_discount, amount_delivery, amount_tax,
    amount_subtotal - amount_discount + amount_delivery + amount_tax
  ) returning * into placed;

  insert into public.order_items (order_id, product_id, name, qty, price, addons)
  select placed.id, i.product_id, i.name, i.qty, i.price, i.addons
  from jsonb_to_recordset(items_snapshot) i(product_id uuid, name text, qty int, price numeric, addons jsonb);
  if p_retry_key is not null then
    insert into pindi_private.order_attempts values (p_retry_key, actor_id, payload_hash, placed.id);
  end if;
  return query select placed.order_number,placed.subtotal,placed.discount,placed.delivery_fee,placed.tax,placed.total;
end
$$;
revoke all on function public.place_order(text,text,text,text,text,text,text,text,numeric,jsonb,uuid)
from public, anon, authenticated;
grant execute on function public.place_order(text,text,text,text,text,text,text,text,numeric,jsonb,uuid)
to anon, authenticated;

create function public.track_order(p_order_number text, p_phone text default null)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  placed public.orders;
  result jsonb;
  proof text := regexp_replace(left(coalesce(p_phone,''),30),'[^0-9]','','g');
  proof_time timestamptz := statement_timestamp();
  allowed integer;
begin
  select * into placed from public.orders where order_number = upper(trim(p_order_number));
  if not found then
    return null;
  end if;
  if (auth.uid() is not null and auth.uid() = placed.customer_id)
     or pindi_private.actor_role() in ('manager','admin','developer') then
    result := to_jsonb(placed);
  else
    if placed.customer_id is not null or placed.source <> 'online'
       or length(proof) not between 9 and 15 then
      return null;
    end if;
    -- Bound attempts per guest order. Keep only one limiter row per order.
    insert into pindi_private.guest_tracking_limits as lim values (placed.id, proof_time, 1)
    on conflict (order_id) do update set
      attempts = case when lim.window_started <= proof_time - interval '10 minutes'
                      then 1 else lim.attempts + 1 end,
      window_started = case when lim.window_started <= proof_time - interval '10 minutes'
                            then proof_time else lim.window_started end
    where lim.attempts < 12 or lim.window_started <= proof_time - interval '10 minutes'
    returning attempts into allowed;
    if allowed is null or (proof is distinct from regexp_replace(placed.phone,'[^0-9]','','g')) then
      return null;
    end if;
    -- Keep successful tracking polls from consuming the failure budget.
    if allowed = 1 then
      delete from pindi_private.guest_tracking_limits where order_id = placed.id;
    else
      update pindi_private.guest_tracking_limits set attempts = attempts - 1 where order_id = placed.id;
    end if;
    result := jsonb_build_object(
      'order_number',placed.order_number,'customer_name','Guest','status',placed.status,
      'source',placed.source,'payment',placed.payment,'placed_at',placed.placed_at,
      'subtotal',placed.subtotal,'discount',placed.discount,'delivery_fee',placed.delivery_fee,
      'tax',placed.tax,'total',placed.total
    );
  end if;
  return result || jsonb_build_object('order_items',coalesce((
    select jsonb_agg(jsonb_build_object(
      'name',i.name,'qty',i.qty,'price',i.price,'product_id',i.product_id,'addons',i.addons) order by i.id)
    from public.order_items i where i.order_id = placed.id
  ),'[]'));
end
$$;
revoke all on function public.track_order(text,text) from public, anon, authenticated;
grant execute on function public.track_order(text,text) to anon, authenticated;

grant update (status) on public.orders to authenticated;
create policy orders_staff_status on public.orders for update to authenticated
using ((select pindi_private.actor_role()) in ('manager','admin','developer'))
with check ((select pindi_private.actor_role()) in ('manager','admin','developer'));

create function pindi_private.order_status_changed() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare actor text := pindi_private.actor_role();
begin
  if actor not in ('manager','admin','developer') and auth.uid() is not null then
    raise exception 'PC: Staff permissions are required.' using errcode = '42501';
  end if;
  if not (
    (new.status = 'cancelled' and old.status in ('pending','preparing','baking','out_for_delivery')
      and (actor in ('admin','developer') or auth.uid() is null))
    or (old.status = 'pending' and new.status = 'preparing')
    or (old.status = 'preparing' and new.status = 'baking')
    or (old.status = 'baking' and new.status = case old.source when 'pos' then 'delivered' else 'out_for_delivery' end)
    or (old.status = 'out_for_delivery' and new.status = 'delivered')
  ) then
    raise exception 'PC: This order cannot move to that status.' using errcode = '22023';
  end if;
  insert into public.activity_logs (actor_id,actor_name,action,target,module,level)
  values (auth.uid(), coalesce((select nullif(name,'') from public.profiles where id = auth.uid()), 'Staff'),
          'Order status: ' || old.status || ' to ' || new.status, new.order_number, 'orders', 'info');
  if new.customer_id is not null then
    insert into public.notifications (customer_id,title,body,type)
    values (new.customer_id, 'Order ' || new.order_number,
            'Status: ' || replace(new.status,'_',' '), 'order');
  end if;
  return new;
end
$$;
revoke all on function pindi_private.order_status_changed() from public, anon, authenticated;
create trigger pindi_order_status_changed after update of status on public.orders
for each row when (old.status is distinct from new.status)
execute function pindi_private.order_status_changed();

create function public.update_order_status(p_order_number text, p_status text) returns void
language plpgsql security invoker set search_path = ''
as $$
begin
  if pindi_private.actor_role() not in ('manager','admin','developer') then
    raise exception 'PC: Staff permissions are required.' using errcode = '42501';
  end if;
  update public.orders set status = p_status where order_number = upper(trim(p_order_number));
  if not found then
    raise exception 'PC: Order not found.' using errcode = '22023';
  end if;
end
$$;
revoke all on function public.update_order_status(text,text) from public, anon, authenticated;
grant execute on function public.update_order_status(text,text) to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime' and not puballtables) then
    alter publication supabase_realtime add table public.orders, public.order_items;
  end if;
end
$$;
