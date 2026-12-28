-- Order emails and account deletion. Safe to run again.

-- ─── Emails waiting to be sent ──────────────────────────────────
-- The database adds a row in the same step as the change it reports, so an
-- email can't be lost if the mail server is down. The app sends and retries.
create table if not exists public.email_outbox (
  id              bigint generated always as identity primary key,
  order_id        uuid not null references public.orders (id) on delete cascade,
  kind            text not null check (kind in ('paid', 'shipped', 'cancelled', 'refunded', 'owner_new_order')),
  ref             text not null default '', -- the refund id, for refunds
  attempts        int not null default 0,
  next_attempt_at timestamptz not null default now(),
  sent_at         timestamptz,
  last_error      text,
  created_at      timestamptz not null default now(),
  unique (order_id, kind, ref) -- each message once
);
create index if not exists email_outbox_due_idx on public.email_outbox (next_attempt_at) where sent_at is null;
alter table public.email_outbox enable row level security; -- no policies: server only

create or replace function public.queue_order_emails()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'paid' and old.status in ('pending_payment', 'expired') then
    insert into public.email_outbox (order_id, kind) values (new.id, 'paid'), (new.id, 'owner_new_order') on conflict do nothing;
  elsif new.status = 'shipped' and old.status = 'packed' then
    insert into public.email_outbox (order_id, kind) values (new.id, 'shipped') on conflict do nothing;
  elsif new.status = 'cancelled' and old.status in ('paid', 'packed', 'shipped') then
    insert into public.email_outbox (order_id, kind) values (new.id, 'cancelled') on conflict do nothing;
  end if;
  return null;
end;
$$;
drop trigger if exists orders_queue_emails on public.orders;
create trigger orders_queue_emails after update of status on public.orders
  for each row when (old.status is distinct from new.status) execute function public.queue_order_emails();

create or replace function public.queue_refund_email()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.email_outbox (order_id, kind, ref) values (new.order_id, 'refunded', new.id::text) on conflict do nothing;
  return null;
end;
$$;
drop trigger if exists refunds_queue_email on public.refunds;
create trigger refunds_queue_email after update of status on public.refunds
  for each row when (old.status = 'pending' and new.status = 'succeeded') execute function public.queue_refund_email();

-- Take some due emails. Each is reserved for 10 minutes, so two servers don't
-- send the same one, and it is tried again if the first attempt never finished.
create or replace function public.claim_emails(p_limit int)
returns setof public.email_outbox
language sql
security definer
set search_path = public
as $$
  update public.email_outbox set attempts = attempts + 1, next_attempt_at = now() + interval '10 minutes'
  where id in (
    select id from public.email_outbox
    where sent_at is null and attempts < 6 and next_attempt_at <= now() and created_at > now() - interval '3 days' -- old news isn't worth sending
    order by id limit p_limit for update skip locked
  )
  returning *;
$$;

-- ─── Delete a customer's account ────────────────────────────────
-- Removes the login, saved addresses and everything in past orders that says
-- who the customer was. What was sold, when, for how much and to which state
-- is kept for tax records. Returns: deleted · open_orders · is_owner
create or replace function public.delete_customer_account(p_user_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  r record;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0)); -- no checkout at the same time
  if exists (select 1 from auth.users u join public.admins a on a.email = lower(u.email) where u.id = p_user_id) then
    return 'is_owner';
  end if;

  perform 1 from public.orders where user_id = p_user_id order by id for update;
  if exists (select 1 from public.orders where user_id = p_user_id and status in ('paid', 'packed', 'shipped'))
     or exists (select 1 from public.payments p join public.orders o on o.id = p.order_id where o.user_id = p_user_id and p.needs_refund)
     or exists (select 1 from public.refunds f join public.orders o on o.id = f.order_id where o.user_id = p_user_id and f.status = 'pending') then
    return 'open_orders';
  end if;

  for r in select id from public.orders where user_id = p_user_id and status = 'pending_payment' loop
    perform public.close_unpaid_order(r.id, 'cancelled');
  end loop;
  delete from public.email_outbox where sent_at is null and order_id in (select id from public.orders where user_id = p_user_id);
  update public.orders set
    -- A late payment for an expired order can still revive it. There's nobody
    -- to send it to any more, so it must be refunded instead.
    status          = case when status = 'expired' then 'cancelled' else status end,
    email           = '',
    address         = jsonb_build_object('name', 'Deleted customer', 'phone', '', 'line1', '', 'line2', '', 'city', '', 'state', coalesce(address ->> 'state', ''), 'pincode', ''),
    tracking_number = '',
    tracking_url    = '',
    cancel_reason   = ''
  where user_id = p_user_id;

  delete from auth.users where id = p_user_id; -- addresses and sessions go with it
  return 'deleted';
end;
$$;

do $$
declare f text;
begin
  foreach f in array array['queue_order_emails()', 'queue_refund_email()', 'claim_emails(int)', 'delete_customer_account(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end;
$$;
