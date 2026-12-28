-- Addresses, orders and payments. Safe to run again.
--
-- Customers can only READ their own orders. Every change to an order, its stock
-- or its payment goes through the functions below, which only the server
-- (service role) may call. All order money is in whole paise.

-- ─── Addresses ──────────────────────────────────────────────────
create table if not exists public.addresses (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  name       text not null check (length(name) between 2 and 80),
  phone      text not null check (phone ~ '^[6-9][0-9]{9}$'),
  line1      text not null check (length(line1) between 3 and 120),
  line2      text not null default '' check (length(line2) <= 120),
  city       text not null check (length(city) between 2 and 60),
  state      text not null check (length(state) between 2 and 60),
  pincode    text not null check (pincode ~ '^[1-9][0-9]{5}$'),
  created_at timestamptz not null default now()
);
create index if not exists addresses_user_idx on public.addresses (user_id, created_at desc);

-- ─── Orders ─────────────────────────────────────────────────────
create table if not exists public.orders (
  id               uuid primary key default gen_random_uuid(),
  -- Short code for people to quote. Random, so it doesn't reveal sales volume.
  number           text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  -- Kept if the account is deleted, because sales records must be retained.
  user_id          uuid references auth.users (id) on delete set null,
  email            text not null,
  checkout_key     uuid not null, -- one per checkout page, so a double tap can't order twice
  status           text not null default 'pending_payment' check (status in
                     ('pending_payment', 'paid', 'packed', 'shipped', 'delivered', 'cancelled', 'expired')),
  is_test          boolean not null default false,
  subtotal_paise   int not null check (subtotal_paise > 0),
  shipping_paise   int not null check (shipping_paise >= 0),
  total_paise      int not null check (total_paise = subtotal_paise + shipping_paise),
  address          jsonb not null, -- copied, so later edits don't change old orders
  age_confirmed_at timestamptz not null default now(),
  created_at       timestamptz not null default now(),
  expires_at       timestamptz not null, -- unpaid stock is held until then
  paid_at          timestamptz,
  unique (user_id, checkout_key)
);
create index if not exists orders_user_idx on public.orders (user_id, created_at desc);
create index if not exists orders_pending_idx on public.orders (expires_at) where status = 'pending_payment';

create table if not exists public.order_items (
  id               bigint generated always as identity primary key,
  order_id         uuid not null references public.orders (id) on delete cascade,
  variant_id       uuid references public.product_variants (id) on delete set null,
  name             text not null, -- name and price as they were when bought
  size             text not null default '',
  colour           text not null default '',
  unit_price_paise int not null check (unit_price_paise > 0),
  quantity         int not null check (quantity between 1 and 10)
);
create index if not exists order_items_order_idx on public.order_items (order_id);
create index if not exists order_items_variant_idx on public.order_items (variant_id);

-- ─── Payments ───────────────────────────────────────────────────
create table if not exists public.payments (
  id                  uuid primary key default gen_random_uuid(),
  order_id            uuid not null references public.orders (id) on delete restrict,
  provider            text not null,
  provider_order_id   text not null, -- the gateway's id for this attempt
  provider_payment_id text,
  amount_paise        int not null check (amount_paise > 0),
  status              text not null default 'created' check (status in ('created', 'succeeded', 'failed')),
  -- Money arrived for an order that can't be fulfilled, or was paid twice.
  needs_refund        boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (provider, provider_order_id)
);
create index if not exists payments_order_idx on public.payments (order_id);

-- Every gateway message handled. The key makes a repeated message harmless.
create table if not exists public.payment_events (
  provider    text not null,
  event_id    text not null,
  payment_id  uuid not null references public.payments (id) on delete cascade,
  result      text not null,
  received_at timestamptz not null default now(),
  primary key (provider, event_id)
);

-- ─── Row Level Security ─────────────────────────────────────────
alter table public.addresses      enable row level security;
alter table public.orders         enable row level security;
alter table public.order_items    enable row level security;
alter table public.payments       enable row level security; -- no policies: server only
alter table public.payment_events enable row level security; -- no policies: server only

drop policy if exists "own addresses" on public.addresses;
create policy "own addresses" on public.addresses
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "read own orders" on public.orders;
create policy "read own orders" on public.orders
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "read own order items" on public.order_items;
create policy "read own order items" on public.order_items
  for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid())));

-- ─── Internal: close an unpaid order and give its stock back ────
create or replace function public.close_unpaid_order(p_order_id uuid, p_status text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Only one caller can win this update, so stock is never returned twice.
  update public.orders set status = p_status where id = p_order_id and status = 'pending_payment';
  if not found then return false; end if;

  -- Always lock variants in the same order, so two orders can't deadlock.
  perform 1 from public.product_variants v
  where v.id in (select variant_id from public.order_items where order_id = p_order_id)
  order by v.id for update;

  update public.product_variants v set stock = v.stock + i.quantity
  from public.order_items i where i.order_id = p_order_id and i.variant_id = v.id;
  return true;
end;
$$;

-- Give back stock from orders that were never paid. Returns how many were closed.
create or replace function public.release_expired_orders()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ids uuid[];
  v_id uuid;
begin
  select coalesce(array_agg(id), '{}') into v_ids from (
    select id from public.orders where status = 'pending_payment' and expires_at < now() for update skip locked
  ) t;
  -- Lock every variant involved up front, in one order (see close_unpaid_order).
  perform 1 from public.product_variants v
  where v.id in (select variant_id from public.order_items where order_id = any (v_ids))
  order by v.id for update;

  foreach v_id in array v_ids loop
    perform public.close_unpaid_order(v_id, 'expired');
  end loop;
  return cardinality(v_ids);
end;
$$;

-- ─── Place an order ─────────────────────────────────────────────
-- p_items: [{"variant_id": uuid, "quantity": int}]
-- Prices are read from the database. Call release_expired_orders() first. Errors the app shows to the customer:
--   out_of_stock · price_changed · bad_cart
create or replace function public.place_order(
  p_user_id uuid,
  p_email text,
  p_checkout_key uuid,
  p_items jsonb,
  p_address jsonb,
  p_expected_total_paise int, -- what the customer saw
  p_shipping_paise int,
  p_free_shipping_from_paise int,
  p_is_test boolean,
  p_hold_minutes int default 30
)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.orders;
  r record;
  v_subtotal int;
  v_shipping int;
  v_lines int;
begin
  -- One checkout at a time per customer.
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));

  select * into o from public.orders where user_id = p_user_id and checkout_key = p_checkout_key;
  if found then return o; end if;

  create temp table if not exists _cart (variant_id uuid primary key, quantity int not null) on commit drop;
  truncate _cart;
  begin
    insert into _cart select (x ->> 'variant_id')::uuid, (x ->> 'quantity')::int from jsonb_array_elements(p_items) x;
  exception when others then
    raise exception 'bad_cart';
  end;
  select count(*) into v_lines from _cart;
  if v_lines not between 1 and 20 or exists (select 1 from _cart where quantity not between 1 and 10) then
    raise exception 'bad_cart';
  end if;

  -- A customer holds stock for one unpaid order only: a new one replaces it.
  -- Lock the old order, then the variants of both orders together.
  perform 1 from public.orders where user_id = p_user_id and status = 'pending_payment' order by id for update;
  perform 1 from public.product_variants v
  where v.id in (select variant_id from _cart)
     or v.id in (select i.variant_id from public.order_items i join public.orders x on x.id = i.order_id
                 where x.user_id = p_user_id and x.status = 'pending_payment')
  order by v.id for update;
  for r in select id from public.orders where user_id = p_user_id and status = 'pending_payment' loop
    perform public.close_unpaid_order(r.id, 'cancelled');
  end loop;

  if (select count(*) from _cart c
      join public.product_variants v on v.id = c.variant_id and v.stock >= c.quantity
      join public.products p on p.id = v.product_id and p.in_stock
      join public.categories k on k.id = p.category_id and k.is_active) <> v_lines then
    raise exception 'out_of_stock';
  end if;

  select sum(round(coalesce(v.price, p.sale_price, p.price) * 100)::int * c.quantity) into v_subtotal
  from _cart c join public.product_variants v on v.id = c.variant_id join public.products p on p.id = v.product_id;

  v_shipping := case when v_subtotal >= p_free_shipping_from_paise then 0 else p_shipping_paise end;
  if v_subtotal + v_shipping <> p_expected_total_paise then
    raise exception 'price_changed';
  end if;

  update public.product_variants v set stock = v.stock - c.quantity from _cart c where c.variant_id = v.id;

  insert into public.orders (user_id, email, checkout_key, is_test, subtotal_paise, shipping_paise, total_paise, address, expires_at)
  values (p_user_id, p_email, p_checkout_key, p_is_test, v_subtotal, v_shipping, v_subtotal + v_shipping, p_address, now() + make_interval(mins => p_hold_minutes))
  returning * into o;

  insert into public.order_items (order_id, variant_id, name, size, colour, unit_price_paise, quantity)
  select o.id, v.id, p.name, v.size, v.colour, round(coalesce(v.price, p.sale_price, p.price) * 100)::int, c.quantity
  from _cart c join public.product_variants v on v.id = c.variant_id join public.products p on p.id = v.product_id
  order by p.name, v.sort_order;

  return o;
end;
$$;

-- ─── Record a verified gateway message ──────────────────────────
-- Call only after checking the message's signature. Safe to call again with the
-- same event. Returns what happened:
--   paid · failed · duplicate · ignored · unknown_payment · amount_mismatch · refund_due
create or replace function public.record_payment_event(
  p_provider text,
  p_event_id text,
  p_provider_order_id text,
  p_provider_payment_id text,
  p_succeeded boolean,
  p_amount_paise int,
  p_currency text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  pay public.payments;
  o public.orders;
  v_order_id uuid;
  v_result text;
begin
  select order_id into v_order_id from public.payments where provider = p_provider and provider_order_id = p_provider_order_id;
  if not found then return 'unknown_payment'; end if;

  -- Order first, then payment: messages about one order are handled one by one.
  select * into o from public.orders where id = v_order_id for update;
  select * into pay from public.payments where provider = p_provider and provider_order_id = p_provider_order_id for update;

  if exists (select 1 from public.payment_events where provider = p_provider and event_id = p_event_id) then
    return 'duplicate';
  end if;

  if pay.status = 'succeeded' then
    v_result := 'ignored'; -- e.g. a late "failed" after success
  elsif not p_succeeded then
    update public.payments set status = 'failed', provider_payment_id = p_provider_payment_id, updated_at = now() where id = pay.id;
    v_result := 'failed'; -- the order stays open, so the customer can try again
  elsif p_amount_paise <> pay.amount_paise or p_currency <> 'INR' then
    -- Never treat a wrong amount as paid. Someone has to look at it.
    update public.payments set needs_refund = true, provider_payment_id = p_provider_payment_id, updated_at = now() where id = pay.id;
    v_result := 'amount_mismatch';
  else
    v_result := 'paid';
    if o.status = 'expired' then
      -- Paid just after the hold ran out: honour it if the stock is still there.
      perform 1 from public.product_variants v
      where v.id in (select variant_id from public.order_items where order_id = o.id) order by v.id for update;
      if exists (
        select 1 from public.order_items i left join public.product_variants v on v.id = i.variant_id
        where i.order_id = o.id and coalesce(v.stock, 0) < i.quantity
      ) then
        v_result := 'refund_due';
      else
        update public.product_variants v set stock = v.stock - i.quantity
        from public.order_items i where i.order_id = o.id and i.variant_id = v.id;
      end if;
    elsif o.status <> 'pending_payment' then
      v_result := 'refund_due'; -- already paid by another attempt, or cancelled
    end if;

    update public.payments
    set status = 'succeeded', provider_payment_id = p_provider_payment_id, needs_refund = (v_result = 'refund_due'), updated_at = now()
    where id = pay.id;
    if v_result = 'paid' then
      update public.orders set status = 'paid', paid_at = now() where id = o.id;
    end if;
  end if;

  insert into public.payment_events (provider, event_id, payment_id, result) values (p_provider, p_event_id, pay.id, v_result);
  return v_result;
end;
$$;

-- The customer cancels an order they haven't paid for.
create or replace function public.cancel_unpaid_order(p_user_id uuid, p_order_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from public.orders where id = p_order_id and user_id = p_user_id) then return false; end if;
  return public.close_unpaid_order(p_order_id, 'cancelled');
end;
$$;

-- Supabase lets everyone call new functions by default. Close that for all of these.
do $$
declare f text;
begin
  foreach f in array array[
    'close_unpaid_order(uuid, text)',
    'release_expired_orders()',
    'place_order(uuid, text, uuid, jsonb, jsonb, int, int, int, boolean, int)',
    'record_payment_event(text, text, text, text, boolean, int, text)',
    'cancel_unpaid_order(uuid, uuid)'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end;
$$;
