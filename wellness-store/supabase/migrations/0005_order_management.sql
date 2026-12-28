-- The owner's side of orders: packing, sending, cancelling and refunding.
-- Safe to run again.
--
-- The owner can READ every order. Changes go through the functions below, which
-- only the server (service role) may call, after it has checked for the owner.

alter table public.orders
  add column if not exists packed_at       timestamptz,
  add column if not exists shipped_at      timestamptz,
  add column if not exists delivered_at    timestamptz,
  add column if not exists cancelled_at    timestamptz,
  -- Customers can read these four.
  add column if not exists courier         text not null default '' check (length(courier) <= 60),
  add column if not exists tracking_number text not null default '' check (length(tracking_number) <= 60),
  add column if not exists tracking_url    text not null default '' check (tracking_url = '' or (tracking_url ~ '^https://' and length(tracking_url) <= 300)),
  add column if not exists cancel_reason   text not null default '' check (length(cancel_reason) <= 200);
create index if not exists orders_status_idx on public.orders (status, created_at desc);
create index if not exists payments_needs_refund_idx on public.payments (order_id) where needs_refund;

-- One row per refund sent to the gateway. The id is also the gateway's
-- idempotency key, so asking twice can't refund twice.
create table if not exists public.refunds (
  id                 uuid primary key,
  payment_id         uuid not null references public.payments (id) on delete restrict,
  order_id           uuid not null references public.orders (id) on delete restrict,
  amount_paise       int not null check (amount_paise > 0),
  status             text not null default 'pending' check (status in ('pending', 'succeeded', 'failed')),
  provider_refund_id text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index if not exists refunds_payment_idx on public.refunds (payment_id);
create index if not exists refunds_order_idx on public.refunds (order_id);

-- Who did what, and when. Only the owner can read it.
create table if not exists public.order_events (
  id         bigint generated always as identity primary key,
  order_id   uuid not null references public.orders (id) on delete cascade,
  actor      text not null,
  action     text not null,
  created_at timestamptz not null default now()
);
create index if not exists order_events_order_idx on public.order_events (order_id, id);

-- ─── Who can read what ──────────────────────────────────────────
alter table public.refunds      enable row level security;
alter table public.order_events enable row level security;

drop policy if exists "admin reads orders" on public.orders;
create policy "admin reads orders" on public.orders for select to authenticated using ((select public.is_admin()));
drop policy if exists "admin reads order items" on public.order_items;
create policy "admin reads order items" on public.order_items for select to authenticated using ((select public.is_admin()));
drop policy if exists "admin reads payments" on public.payments;
create policy "admin reads payments" on public.payments for select to authenticated using ((select public.is_admin()));
drop policy if exists "admin reads refunds" on public.refunds;
create policy "admin reads refunds" on public.refunds for select to authenticated using ((select public.is_admin()));
drop policy if exists "admin reads order events" on public.order_events;
create policy "admin reads order events" on public.order_events for select to authenticated using ((select public.is_admin()));
drop policy if exists "read own refunds" on public.refunds;
create policy "read own refunds" on public.refunds
  for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid())));

-- ─── Move an order one step, forward or back ────────────────────
-- p_from is the status the owner was looking at. If it has changed since,
-- nothing happens and this returns false.
create or replace function public.move_order(
  p_order_id uuid,
  p_from text,
  p_to text,
  p_actor text,
  p_courier text default '',
  p_tracking_number text default '',
  p_tracking_url text default ''
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if (p_from, p_to) not in (
    ('paid', 'packed'), ('packed', 'shipped'), ('shipped', 'delivered'),
    ('packed', 'paid'), ('shipped', 'packed'), ('delivered', 'shipped'), -- undo a wrong tap
    ('shipped', 'shipped')                                               -- correct the tracking details
  ) then
    raise exception 'bad_move';
  end if;
  if p_to = 'shipped' and p_from <> 'delivered' and coalesce(p_courier, '') = '' then
    raise exception 'courier_required';
  end if;

  update public.orders set
    status          = p_to,
    packed_at       = case when p_to = 'packed' and p_from = 'paid' then now() when p_to = 'paid' then null else packed_at end,
    shipped_at      = case when p_to = 'shipped' and p_from = 'packed' then now() when p_to = 'packed' then null else shipped_at end,
    delivered_at    = case when p_to = 'delivered' then now() else null end,
    courier         = case when p_to = 'packed' then '' when p_to = 'shipped' and p_from <> 'delivered' then p_courier else courier end,
    tracking_number = case when p_to = 'packed' then '' when p_to = 'shipped' and p_from <> 'delivered' then p_tracking_number else tracking_number end,
    tracking_url    = case when p_to = 'packed' then '' when p_to = 'shipped' and p_from <> 'delivered' then p_tracking_url else tracking_url end
  where id = p_order_id and status = p_from;
  if not found then return false; end if;

  insert into public.order_events (order_id, actor, action)
  values (p_order_id, p_actor, case when p_from = p_to then 'Tracking details changed' else p_from || ' → ' || p_to end);
  return true;
end;
$$;

-- ─── Cancel an order that was paid for ──────────────────────────
-- Marks the payment as owed back in the same step, so it can't be forgotten if
-- the refund itself then fails. A delivered order is refunded, not cancelled.
create or replace function public.cancel_paid_order(p_order_id uuid, p_from text, p_reason text, p_restock boolean, p_actor text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_from not in ('paid', 'packed', 'shipped') then raise exception 'bad_move'; end if;

  update public.orders set status = 'cancelled', cancelled_at = now(), cancel_reason = p_reason
  where id = p_order_id and status = p_from;
  if not found then return false; end if;

  update public.payments p set needs_refund = true, updated_at = now()
  where p.order_id = p_order_id and p.status = 'succeeded'
    and p.amount_paise > (select coalesce(sum(r.amount_paise), 0) from public.refunds r where r.payment_id = p.id and r.status = 'succeeded');

  if p_restock then
    perform 1 from public.product_variants v
    where v.id in (select variant_id from public.order_items where order_id = p_order_id) order by v.id for update;
    update public.product_variants v set stock = v.stock + i.quantity
    from public.order_items i where i.order_id = p_order_id and i.variant_id = v.id;
  end if;

  insert into public.order_events (order_id, actor, action)
  values (p_order_id, p_actor, p_from || ' → cancelled' || case when p_restock then ', items back in stock' else ', items not restocked' end);
  return true;
end;
$$;

-- ─── Refunds ────────────────────────────────────────────────────
-- Reserve the amount before asking the gateway, so refunds can never add up to
-- more than was paid. The same id returns the same refund.
create or replace function public.start_refund(p_refund_id uuid, p_payment_id uuid, p_amount_paise int, p_actor text)
returns public.refunds
language plpgsql
security definer
set search_path = public
as $$
declare
  pay public.payments;
  ref public.refunds;
begin
  select * into pay from public.payments where id = p_payment_id for update;
  if not found or pay.status <> 'succeeded' then raise exception 'not_refundable'; end if;

  select * into ref from public.refunds where id = p_refund_id;
  if found then
    if ref.payment_id <> p_payment_id then raise exception 'not_refundable'; end if;
    return ref;
  end if;

  if p_amount_paise is null or p_amount_paise < 1 or p_amount_paise > pay.amount_paise -
     (select coalesce(sum(amount_paise), 0) from public.refunds where payment_id = pay.id and status <> 'failed') then
    raise exception 'too_much';
  end if;

  insert into public.refunds (id, payment_id, order_id, amount_paise) values (p_refund_id, pay.id, pay.order_id, p_amount_paise) returning * into ref;
  insert into public.order_events (order_id, actor, action)
  values (pay.order_id, p_actor, 'Refund of ₹' || to_char(p_amount_paise / 100.0, 'FM9999999990.00') || ' started');
  return ref;
end;
$$;

-- Record the gateway's answer. Only a pending refund can change.
create or replace function public.finish_refund(p_refund_id uuid, p_status text, p_provider_refund_id text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  ref public.refunds;
begin
  if p_status not in ('succeeded', 'failed') then raise exception 'bad_status'; end if;
  perform 1 from public.payments where id = (select payment_id from public.refunds where id = p_refund_id) for update;

  update public.refunds set status = p_status, provider_refund_id = p_provider_refund_id, updated_at = now()
  where id = p_refund_id and status = 'pending' returning * into ref;
  if not found then return false; end if;

  update public.payments p set needs_refund = false, updated_at = now()
  where p.id = ref.payment_id and p.needs_refund
    and p.amount_paise <= (select coalesce(sum(r.amount_paise), 0) from public.refunds r where r.payment_id = p.id and r.status = 'succeeded');

  insert into public.order_events (order_id, actor, action)
  values (ref.order_id, 'Payment gateway', 'Refund of ₹' || to_char(ref.amount_paise / 100.0, 'FM9999999990.00') || ' ' || p_status);
  return true;
end;
$$;

-- A payment of the wrong amount can't be refunded from here, because we never
-- accepted it. The owner refunds it in the gateway's dashboard, then ticks it off.
create or replace function public.settle_wrong_payment(p_payment_id uuid, p_actor text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
begin
  update public.payments set needs_refund = false, updated_at = now()
  where id = p_payment_id and needs_refund and status <> 'succeeded' returning order_id into v_order_id;
  if not found then return false; end if;
  insert into public.order_events (order_id, actor, action) values (v_order_id, p_actor, 'Wrong-amount payment marked as returned by hand');
  return true;
end;
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'move_order(uuid, text, text, text, text, text, text)',
    'cancel_paid_order(uuid, text, text, boolean, text)',
    'start_refund(uuid, uuid, int, text)',
    'finish_refund(uuid, text, text)',
    'settle_wrong_payment(uuid, text)'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end;
$$;
