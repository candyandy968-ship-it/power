-- A kitchen read model over the existing orders workflow. Fulfilment details
-- and contact information remain on the separately authorized orders endpoint.
create index orders_kitchen_pending_idx on public.orders (placed_at, id)
  where status in ('pending','preparing','baking');

create view public.kitchen_queue with (security_invoker = true) as
select o.order_number, o.source, o.status, o.placed_at,
       coalesce((
         select jsonb_agg(jsonb_build_object(
           'name',i.name,'qty',i.qty,'add_ons',(
             select coalesce(jsonb_agg(a.addon->>'name'),'[]') from jsonb_array_elements(i.addons) a(addon)
           )
         ) order by i.id)
         from public.order_items i where i.order_id = o.id
       ),'[]') as items
from public.orders o
where o.status in ('pending','preparing','baking')
  and (select pindi_private.actor_role()) in ('manager','admin','developer');
revoke all on public.kitchen_queue from public, anon, authenticated;
grant select on public.kitchen_queue to authenticated;

create function public.advance_kitchen_order(p_order_number text, p_expected_status text)
returns text language plpgsql security invoker set search_path = ''
as $$
declare next_status text;
begin
  if pindi_private.actor_role() not in ('manager','admin','developer') then
    raise exception 'PC: Staff permissions are required.' using errcode = '42501';
  end if;
  update public.orders o
  set status = case o.status
    when 'pending' then 'preparing'
    when 'preparing' then 'baking'
    when 'baking' then case o.source when 'pos' then 'delivered' else 'out_for_delivery' end
  end
  where o.order_number = upper(trim(p_order_number))
    and o.status = p_expected_status and o.status in ('pending','preparing','baking')
  returning o.status into next_status;
  if not found then
    raise exception 'PC: This kitchen order changed. Refresh the queue.' using errcode = '40001';
  end if;
  return next_status;
end
$$;
revoke all on function public.advance_kitchen_order(text,text) from public, anon, authenticated;
grant execute on function public.advance_kitchen_order(text,text) to authenticated;
