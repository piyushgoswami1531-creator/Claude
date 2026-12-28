-- Product variants (pack/size + colour) with their own stock and optional price,
-- plus the legal details shown on each listing. Safe to run again.

alter table public.products
  add column if not exists material text,
  add column if not exists country_of_origin text,
  add column if not exists maker text; -- manufacturer or importer, with address

create table if not exists public.product_variants (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  size       text not null default '', -- '' when the product has no sizes
  colour     text not null default '',
  -- What the customer pays for this variant. Null: use the product's price.
  price      numeric(10, 2) check (price is null or price > 0),
  stock      int not null default 0 check (stock >= 0),
  sort_order int not null default 0,
  unique (product_id, size, colour)
);

-- Products made before variants existed start at zero stock, so nothing can
-- be oversold. The owner enters the real numbers in the admin.
insert into public.product_variants (product_id, size, colour, sort_order)
select p.id, coalesce(s.v, ''), coalesce(c.v, ''), (row_number() over (partition by p.id order by s.ord, c.ord))::int - 1
from public.products p
left join lateral unnest(p.sizes) with ordinality s (v, ord) on true
left join lateral unnest(p.colours) with ordinality c (v, ord) on true
where not exists (select 1 from public.product_variants x where x.product_id = p.id)
on conflict do nothing;

alter table public.product_variants enable row level security;

drop policy if exists "variants are public" on public.product_variants;
create policy "variants are public" on public.product_variants for select using (true);

drop policy if exists "admin writes variants" on public.product_variants;
create policy "admin writes variants" on public.product_variants
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Save a product's variants in one transaction (used by the admin app).
-- Each item: {size, colour, price, stock, was}. `was` is the stock the owner saw
-- when the form opened. Only the difference is applied, so an order placed while
-- the form was open isn't undone.
create or replace function public.save_product_variants(p_product_id uuid, p_variants jsonb)
returns void
language plpgsql
security invoker -- runs as the caller, so the RLS policies still apply
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  delete from public.product_variants v
  where v.product_id = p_product_id
    and not exists (
      select 1 from jsonb_array_elements(p_variants) x
      where coalesce(x ->> 'size', '') = v.size and coalesce(x ->> 'colour', '') = v.colour
    );

  insert into public.product_variants as v (product_id, size, colour, price, stock, sort_order)
  select p_product_id, coalesce(x ->> 'size', ''), coalesce(x ->> 'colour', ''), (x ->> 'price')::numeric, (x ->> 'stock')::int, (ord - 1)::int
  from jsonb_array_elements(p_variants) with ordinality as t (x, ord)
  on conflict (product_id, size, colour) do update
    set price = excluded.price,
        sort_order = excluded.sort_order,
        stock = greatest(0, v.stock + excluded.stock - coalesce((
          select (y ->> 'was')::int from jsonb_array_elements(p_variants) y
          where coalesce(y ->> 'size', '') = v.size and coalesce(y ->> 'colour', '') = v.colour
          limit 1
        ), 0));
end;
$$;
revoke all on function public.save_product_variants(uuid, jsonb) from public, anon;
grant execute on function public.save_product_variants(uuid, jsonb) to authenticated;
