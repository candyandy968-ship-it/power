-- Public settings contain only storefront data. Manual wallet references are
-- order data, and provider credentials have no place in this table.
create table public.store_settings (
  id integer primary key default 1 check (id = 1),
  revision integer not null default 1 check (revision > 0),
  online_open boolean not null default true,
  pos_open boolean not null default true,
  online_methods text[] not null default array['cod','easypaisa','jazzcash'],
  pos_methods text[] not null default array['cod','easypaisa','jazzcash'],
  delivery_fee numeric(10,2) not null default 149 check (delivery_fee between 0 and 100000),
  tax_rate numeric(7,6) not null default 0.05 check (tax_rate between 0 and 1),
  hours_label text not null default '11:00 AM – 2:00 AM, daily' check (length(trim(hours_label)) between 1 and 160),
  updated_at timestamptz not null default now(),
  check (online_methods <@ array['cod','easypaisa','jazzcash'] and array_position(online_methods,null) is null),
  check (pos_methods <@ array['cod','easypaisa','jazzcash'] and array_position(pos_methods,null) is null)
);
insert into public.store_settings default values;
alter table public.store_settings enable row level security;
revoke all on public.store_settings from public, anon, authenticated;
grant select (id,revision,online_open,online_methods,delivery_fee,tax_rate,hours_label)
on public.store_settings to anon, authenticated;
create policy store_settings_read on public.store_settings for select to anon, authenticated using (true);

create view public.storefront_settings with (security_invoker = true) as
select revision, online_open, online_methods, delivery_fee, tax_rate, hours_label
from public.store_settings where id = 1;
revoke all on public.storefront_settings from public, anon, authenticated;
grant select on public.storefront_settings to anon, authenticated;

create function public.get_store_settings() returns public.store_settings
language plpgsql stable security definer set search_path = ''
as $$
declare settings public.store_settings;
begin
  if pindi_private.actor_role() not in ('admin','developer') then
    raise exception 'PC: Settings require administrator access.' using errcode = '42501';
  end if;
  select * into strict settings from public.store_settings where id = 1;
  return settings;
end
$$;

create function public.update_store_settings(
  p_revision integer, p_online_open boolean, p_pos_open boolean,
  p_online_methods text[], p_pos_methods text[], p_delivery_fee numeric,
  p_tax_rate numeric, p_hours_label text
) returns public.store_settings
language plpgsql security definer set search_path = ''
as $$
declare updated public.store_settings;
begin
  if pindi_private.actor_role() not in ('admin','developer') then
    raise exception 'PC: Settings require administrator access.' using errcode = '42501';
  end if;
  update public.store_settings
  set revision = revision + 1, online_open = p_online_open, pos_open = p_pos_open,
      online_methods = p_online_methods, pos_methods = p_pos_methods,
      delivery_fee = p_delivery_fee, tax_rate = p_tax_rate,
      hours_label = trim(p_hours_label), updated_at = now()
  where id = 1 and revision = p_revision
  returning * into updated;
  if not found then
    raise exception 'PC: Settings changed. Reload and try again.' using errcode = '40001';
  end if;
  insert into public.activity_logs (actor_id,actor_name,action,target,module,level)
  select id, coalesce(nullif(name,''),'Staff'), 'Published store settings',
         updated.revision::text, 'store', 'info'
  from public.profiles where id = auth.uid();
  return updated;
end
$$;
revoke all on function public.get_store_settings() from public, anon, authenticated;
revoke all on function public.update_store_settings(integer,boolean,boolean,text[],text[],numeric,numeric,text)
from public, anon, authenticated;
grant execute on function public.get_store_settings(),
  public.update_store_settings(integer,boolean,boolean,text[],text[],numeric,numeric,text) to authenticated;
