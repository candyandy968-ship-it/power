-- Resolve roles from current database state, never from editable user metadata.
grant usage on schema pindi_private to anon, authenticated;

create function pindi_private.actor_role() returns text
language sql stable security definer set search_path = ''
as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'customer')
$$;
revoke all on function pindi_private.actor_role() from public, anon, authenticated;
grant execute on function pindi_private.actor_role() to authenticated;

create function pindi_private.provision_profile() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.email is null then
    return new;
  end if;
  insert into public.profiles (id, email, name, phone)
    values (new.id, new.email, left(trim(new.raw_user_meta_data->>'name'),120),
            left(trim(new.raw_user_meta_data->>'phone'),30))
    on conflict (id) do update set email = excluded.email;
  return new;
end
$$;
revoke all on function pindi_private.provision_profile() from public, anon, authenticated;
create trigger pindi_provision_profile after insert or update of email on auth.users
for each row execute function pindi_private.provision_profile();

grant select on public.profiles to authenticated;
grant update (name, phone, role) on public.profiles to authenticated;

create policy profiles_read on public.profiles for select to authenticated
using (id = (select auth.uid()) or
       (select pindi_private.actor_role()) in ('manager','admin','developer'));
create policy profiles_edit on public.profiles for update to authenticated
using (id = (select auth.uid()) or (select pindi_private.actor_role()) in ('admin','developer'))
with check (id = (select auth.uid()) or (select pindi_private.actor_role()) in ('admin','developer'));

create function pindi_private.guard_profile_edit() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare actor text := pindi_private.actor_role();
begin
  -- Trusted migrations/Dashboard run without an application JWT. There is no
  -- public execute grant and the API always supplies JWT claims.
  if auth.uid() is null then
    return new;
  end if;
  if old.id <> auth.uid() and (new.name, new.phone) is distinct from (old.name, old.phone) then
    raise exception 'PC: Only the account owner can edit personal details.' using errcode = '42501';
  end if;
  if new.role is distinct from old.role then
    if old.id = auth.uid()
      or actor not in ('admin','developer')
      or (actor = 'admin' and (old.role in ('admin','developer') or new.role in ('admin','developer')))
    then
      raise exception 'PC: You cannot make that role change.' using errcode = '42501';
    end if;
    insert into public.activity_logs (actor_id, actor_name, action, target, module, level)
    select id, coalesce(nullif(name,''), 'Staff'), 'Changed role from ' || old.role || ' to ' || new.role,
           old.id::text, 'staff', 'warning' from public.profiles where id = auth.uid();
  end if;
  return new;
end
$$;
revoke all on function pindi_private.guard_profile_edit() from public, anon, authenticated;
create trigger pindi_guard_profile_edit before update of name, phone, role on public.profiles
for each row execute function pindi_private.guard_profile_edit();

grant select on public.categories, public.products, public.add_ons, public.offers, public.reviews
to anon, authenticated;
grant insert, update, delete on public.categories, public.products, public.add_ons, public.offers
to authenticated;

create policy categories_public on public.categories for select to anon, authenticated using (is_visible);
create policy products_public on public.products for select to anon, authenticated
using (is_available and exists (
  select 1 from public.categories c where c.id = category_id and c.is_visible
));
create policy addons_public on public.add_ons for select to anon, authenticated using (is_active);
create policy offers_public on public.offers for select to anon, authenticated using (is_active);
create policy reviews_public on public.reviews for select to anon, authenticated using (status = 'approved');

create policy categories_staff on public.categories for all to authenticated
using ((select pindi_private.actor_role()) in ('manager','admin','developer'))
with check ((select pindi_private.actor_role()) in ('manager','admin','developer'));
create policy products_staff on public.products for all to authenticated
using ((select pindi_private.actor_role()) in ('manager','admin','developer'))
with check ((select pindi_private.actor_role()) in ('manager','admin','developer'));
create policy addons_staff on public.add_ons for all to authenticated
using ((select pindi_private.actor_role()) in ('admin','developer'))
with check ((select pindi_private.actor_role()) in ('admin','developer'));
create policy offers_staff on public.offers for all to authenticated
using ((select pindi_private.actor_role()) in ('admin','developer'))
with check ((select pindi_private.actor_role()) in ('admin','developer'));

grant insert (author,rating,body,product_name,status) on public.reviews to anon, authenticated;
grant update (status,featured), delete on public.reviews to authenticated;
create policy reviews_submit on public.reviews for insert to anon, authenticated
with check (status = 'pending' and not featured);
create policy reviews_staff on public.reviews for all to authenticated
using ((select pindi_private.actor_role()) in ('manager','admin','developer'))
with check ((select pindi_private.actor_role()) in ('manager','admin','developer'));
-- Keep the public pending-only INSERT rule even for staff using the public form.
create policy reviews_insert_pending on public.reviews as restrictive for insert to anon, authenticated
with check (status = 'pending' and not featured);

grant select, delete on public.promo_codes to authenticated;
grant insert (code,discount_type,discount_value,usage_limit,expires_at,active),
      update (code,discount_type,discount_value,usage_limit,expires_at,active)
on public.promo_codes to authenticated;
create policy promotions_staff on public.promo_codes for all to authenticated
using ((select pindi_private.actor_role()) in ('admin','developer'))
with check ((select pindi_private.actor_role()) in ('admin','developer'));

grant select on public.orders, public.order_items to authenticated;
create policy orders_read on public.orders for select to authenticated
using (customer_id = (select auth.uid()) or
       (select pindi_private.actor_role()) in ('manager','admin','developer'));
create policy order_items_read on public.order_items for select to authenticated
using (exists (select 1 from public.orders o where o.id = order_id));

grant select, delete on public.saved_addresses to authenticated;
grant insert (customer_id,label,line,is_default), update (label,line,is_default)
on public.saved_addresses to authenticated;
create policy addresses_owner on public.saved_addresses for all to authenticated
using (customer_id = (select auth.uid())) with check (customer_id = (select auth.uid()));

grant select, update (unread) on public.notifications to authenticated;
create policy notifications_read on public.notifications for select to authenticated
using (customer_id = (select auth.uid()));
create policy notifications_mark_read on public.notifications for update to authenticated
using (customer_id = (select auth.uid())) with check (customer_id = (select auth.uid()) and not unread);

grant select on public.activity_logs to authenticated;
create policy logs_read on public.activity_logs for select to authenticated
using ((select pindi_private.actor_role()) in ('admin','developer'));

grant select on public.reports to authenticated;
grant insert (id,type,format,range,status,created_by_name), update (status) on public.reports to authenticated;
create policy reports_read on public.reports for select to authenticated
using ((select pindi_private.actor_role()) in ('admin','developer'));
create policy reports_start on public.reports for insert to authenticated
with check ((select pindi_private.actor_role()) in ('admin','developer') and status = 'processing');
create policy reports_finish on public.reports for update to authenticated
using ((select pindi_private.actor_role()) in ('admin','developer') and status = 'processing')
with check ((select pindi_private.actor_role()) in ('admin','developer') and status in ('ready','failed'));

create function public.log_activity(p_action text, p_target text, p_module text, p_level text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if pindi_private.actor_role() not in ('admin','developer') then
    raise exception 'PC: Staff permissions are required.' using errcode = '42501';
  end if;
  if length(trim(coalesce(p_action,''))) not between 1 and 160
    or length(coalesce(p_target,'')) > 160 or length(trim(coalesce(p_module,''))) not between 1 and 60
    or coalesce(p_level,'') not in ('info','warning','critical') then
    raise exception 'PC: Invalid activity details.' using errcode = '22023';
  end if;
  insert into public.activity_logs (actor_id,actor_name,action,target,module,level)
  select id, coalesce(nullif(name,''),'Staff'), '[Manual] ' || trim(p_action), coalesce(p_target,''),
         trim(p_module), p_level
  from public.profiles where id = auth.uid();
end
$$;
revoke all on function public.log_activity(text,text,text,text) from public, anon, authenticated;
grant execute on function public.log_activity(text,text,text,text) to authenticated;
