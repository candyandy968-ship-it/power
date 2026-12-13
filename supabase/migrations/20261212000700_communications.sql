create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 2 and 120),
  email text not null check (length(email) between 3 and 254),
  subject text not null check (length(subject) between 3 and 160),
  message text not null check (length(message) between 10 and 4000),
  received_at timestamptz not null default now(),
  handled_at timestamptz,
  handled_by uuid references public.profiles(id) on delete set null
);
create index contact_recent_idx on public.contact_messages (received_at desc, id);
create index contact_sender_recent_idx on public.contact_messages (email, received_at desc);
create index contact_handler_idx on public.contact_messages (handled_by);
alter table public.contact_messages enable row level security;
revoke all on public.contact_messages from public, anon, authenticated;
grant select on public.contact_messages to authenticated;
create policy contact_staff_read on public.contact_messages for select to authenticated
using ((select pindi_private.actor_role()) in ('admin','developer'));

create function public.submit_contact(p_name text, p_email text, p_subject text, p_message text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  sender text := lower(trim(coalesce(p_email,'')));
  received_id uuid;
begin
  if length(trim(coalesce(p_name,''))) not between 2 and 120
     or length(sender) not between 3 and 254
     or sender !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
     or length(trim(coalesce(p_subject,''))) not between 3 and 160
     or length(trim(coalesce(p_message,''))) not between 10 and 4000 then
    raise exception 'PC: Check your contact details and message.' using errcode = '22023';
  end if;
  -- Serialize the bounded checks and insert so concurrent requests cannot
  -- exceed the caps. These caps are a storage guard, not sender verification.
  perform pg_advisory_xact_lock(943731726);
  if (select count(*) from public.contact_messages where email = sender
      and received_at > now() - interval '1 hour') >= 3
     or (select count(*) from public.contact_messages where received_at > now() - interval '1 day') >= 200 then
    raise sqlstate 'PT429' using message = 'PC: The inbox is busy. Please try again later.';
  end if;
  insert into public.contact_messages (name,email,subject,message)
  values (trim(p_name),sender,trim(p_subject),trim(p_message))
  returning id into received_id;
  return received_id;
end
$$;

create function public.mark_contact_handled(p_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if pindi_private.actor_role() not in ('admin','developer') then
    raise exception 'PC: Inbox management requires administrator access.' using errcode = '42501';
  end if;
  update public.contact_messages
  set handled_at = coalesce(handled_at, now()),
      handled_by = case when handled_at is null then auth.uid() else handled_by end
  where id = p_id;
  if not found then
    raise exception 'PC: Message not found.' using errcode = '22023';
  end if;
end
$$;

revoke all on function public.submit_contact(text,text,text,text), public.mark_contact_handled(uuid)
from public, anon, authenticated;
grant execute on function public.submit_contact(text,text,text,text) to anon, authenticated;
grant execute on function public.mark_contact_handled(uuid) to authenticated;
