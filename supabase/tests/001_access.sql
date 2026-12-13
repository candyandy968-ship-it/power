begin;
select '1..1';

insert into auth.users (id,email,raw_user_meta_data) values
  ('a0000000-0000-4000-8000-000000000001','customer-a@example.test','{"name":"A","role":"developer"}'),
  ('a0000000-0000-4000-8000-000000000002','customer-b@example.test','{"name":"B"}'),
  ('a0000000-0000-4000-8000-000000000003','manager@example.test','{"name":"Manager"}'),
  ('a0000000-0000-4000-8000-000000000004','admin@example.test','{"name":"Admin"}'),
  ('a0000000-0000-4000-8000-000000000005','developer@example.test','{"name":"Developer"}');
update public.profiles set role = 'manager' where email = 'manager@example.test';
update public.profiles set role = 'admin' where email = 'admin@example.test';
update public.profiles set role = 'developer' where email = 'developer@example.test';

set local role anon;
insert into public.reviews (author,rating,body) values ('Demo reviewer',5,'Synthetic pending review');
do $$
begin
  if (select count(*) from public.products) <> 1 or
     exists (select 1 from public.reviews where author = 'Demo reviewer') or
     has_table_privilege('anon','public.orders','select') or
     has_schema_privilege('anon','pindi_private','create') then
    raise exception 'Anonymous access boundary failed';
  end if;
  begin
    insert into public.reviews (author,rating,body,status) values ('Unmoderated',5,'Synthetic review','approved');
    raise exception 'Anonymous review was approved without moderation';
  exception when insufficient_privilege then null;
  end;
end
$$;

set local role authenticated;
set local request.jwt.claim.sub = 'a0000000-0000-4000-8000-000000000001';
insert into public.saved_addresses (customer_id,label,line) values
  ('a0000000-0000-4000-8000-000000000001','Demo','Synthetic address');
do $$
begin
  if (select count(*) from public.profiles) <> 1 or (select role from public.profiles) <> 'customer' then
    raise exception 'Profile isolation or signup role failed';
  end if;
  begin
    update public.profiles set role = 'developer' where id = auth.uid();
    raise exception 'Self-promotion was accepted';
  exception when insufficient_privilege then null;
  end;
end
$$;
set local request.jwt.claim.sub = 'a0000000-0000-4000-8000-000000000002';
do $$
begin
  if exists (select 1 from public.saved_addresses) then
    raise exception 'Customer can read someone else''s address';
  end if;
end
$$;
set local request.jwt.claim.sub = 'a0000000-0000-4000-8000-000000000003';
do $$
begin
  if (select count(*) from public.products) <> 3 then
    raise exception 'Manager cannot manage the full catalog';
  end if;
  if exists (select 1 from public.profiles where role <> 'customer' and id <> auth.uid()) then
    raise exception 'Manager can browse the staff directory';
  end if;
  if not exists (select 1 from public.profiles where role = 'customer') then
    raise exception 'Manager cannot read customers';
  end if;
  if exists (select 1 from public.promo_codes) or exists (select 1 from public.saved_addresses) then
    raise exception 'Manager can access protected data';
  end if;
end
$$;
set local request.jwt.claim.sub = 'a0000000-0000-4000-8000-000000000004';
update public.profiles set role = 'manager' where email = 'customer-b@example.test';
do $$
begin
  if not exists (select 1 from public.activity_logs where module = 'staff') then
    raise exception 'Role change did not write an audit event';
  end if;
  begin
    update public.profiles set role = 'developer' where email = 'customer-a@example.test';
    raise exception 'Admin can assign developer role';
  exception when insufficient_privilege then null;
  end;
end
$$;
set local request.jwt.claim.sub = 'a0000000-0000-4000-8000-000000000005';
update public.profiles set role = 'admin' where email = 'customer-a@example.test';
do $$
begin
  if (select role from public.profiles where email = 'customer-a@example.test') <> 'admin' then
    raise exception 'Developer could not promote the target account';
  end if;
end
$$;
select 'ok 1 - actor access, RLS, grants and audited role changes';
rollback;
