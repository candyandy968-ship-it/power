-- Managers operate the customer and kitchen surfaces. Staff directory access
-- belongs to the accounts that can manage staff assignments.
alter policy profiles_read on public.profiles
using (
  id = (select auth.uid())
  or (select pindi_private.actor_role()) in ('admin','developer')
  or (role = 'customer' and (select pindi_private.actor_role()) = 'manager')
);
