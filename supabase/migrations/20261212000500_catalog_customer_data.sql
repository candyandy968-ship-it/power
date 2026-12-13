create unique index saved_addresses_one_default_idx on public.saved_addresses (customer_id) where is_default;

create function public.add_saved_address(p_label text, p_line text) returns public.saved_addresses
language plpgsql security definer set search_path = ''
as $$
declare
  customer uuid := auth.uid();
  saved public.saved_addresses;
begin
  perform 1 from public.profiles where id = customer for update;
  if not found then
    raise exception 'PC: Sign in to manage your addresses.' using errcode = '42501';
  end if;
  insert into public.saved_addresses (customer_id,label,line,is_default)
  values (customer, trim(p_label), trim(p_line),
          not exists (select 1 from public.saved_addresses where customer_id = customer))
  returning * into saved;
  return saved;
end
$$;

create function public.set_default_address(p_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare customer uuid := auth.uid();
begin
  perform 1 from public.profiles where id = customer for update;
  if not found then
    raise exception 'PC: Sign in to manage your addresses.' using errcode = '42501';
  end if;
  perform 1 from public.saved_addresses where id = p_id and customer_id = customer for update;
  if not found then
    raise exception 'PC: Address not found.' using errcode = '22023';
  end if;
  update public.saved_addresses set is_default = false
    where customer_id = customer and id <> p_id and is_default;
  update public.saved_addresses set is_default = true where id = p_id;
end
$$;

create function public.reorder_categories(p_ids uuid[]) returns void
language plpgsql security invoker set search_path = ''
as $$
begin
  if pindi_private.actor_role() not in ('manager','admin','developer') then
    raise exception 'PC: Staff permissions are required.' using errcode = '42501';
  end if;
  if p_ids is null or cardinality(p_ids) > 1000 then
    raise exception 'PC: Invalid category list.' using errcode = '22023';
  end if;
  lock table public.categories in share row exclusive mode;
  if cardinality(p_ids) <> (select count(*) from public.categories)
    or cardinality(p_ids) <> (select count(distinct id) from unnest(p_ids) ids(id))
    or exists (select 1 from unnest(p_ids) ids(id)
               where not exists (select 1 from public.categories c where c.id = ids.id)) then
    raise exception 'PC: The category list changed. Reload and try again.' using errcode = '22023';
  end if;
  update public.categories c set sort_order = ids.ordinality::integer
  from unnest(p_ids) with ordinality ids(id,ordinality) where c.id = ids.id;
end
$$;

create function public.my_order_stats() returns table (orders bigint, spent numeric)
language sql stable security invoker set search_path = ''
as $$
  select count(*), coalesce(sum(o.total),0)
  from public.orders o where o.customer_id = auth.uid() and o.status <> 'cancelled'
$$;

revoke all on function public.add_saved_address(text,text), public.set_default_address(uuid),
  public.reorder_categories(uuid[]), public.my_order_stats() from public, anon, authenticated;
grant execute on function public.add_saved_address(text,text), public.set_default_address(uuid),
  public.reorder_categories(uuid[]), public.my_order_stats() to authenticated;
