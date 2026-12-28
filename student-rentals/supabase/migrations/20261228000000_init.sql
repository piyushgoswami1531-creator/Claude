-- Student rentals: schema, row level security and storage rules.
-- Safe to run once on a fresh Supabase project (SQL editor or `supabase db push`).

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Admin: exactly one row, added by hand (see README). Nobody can write to this
-- table through the API, so an account can never promote itself.
-- ---------------------------------------------------------------------------
create table public.admins (
  singleton boolean primary key default true check (singleton),
  user_id uuid not null unique references auth.users (id) on delete cascade
);

create schema if not exists private;

create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

revoke all on function private.is_admin() from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.settings (
  id boolean primary key default true check (id),
  site_name text not null check (char_length(site_name) between 1 and 60),
  -- Digits only with country code, e.g. 91XXXXXXXXXX. Empty hides WhatsApp buttons.
  whatsapp_number text not null default '' check (whatsapp_number ~ '^([1-9][0-9]{9,14})?$'),
  message_template text not null check (char_length(message_template) between 1 and 1000),
  general_message text not null check (char_length(general_message) between 1 and 500),
  -- A listing counts as "near" a college when it is within this distance.
  nearby_km numeric(4, 1) not null default 5 check (nearby_km > 0 and nearby_km <= 50),
  updated_at timestamptz not null default now()
);

create table public.colleges (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  short_name text not null check (char_length(short_name) between 1 and 20),
  name text not null check (char_length(name) between 1 and 120),
  sort_order int not null default 0
);

create table public.areas (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 80),
  sort_order int not null default 0
);

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 5 and 100),
  description text not null default '' check (char_length(description) <= 3000),
  type text not null check (type in ('pg', 'flat', 'house', 'room')),
  rent int not null check (rent between 500 and 500000),
  deposit int not null default 0 check (deposit between 0 and 2000000),
  area_id uuid not null references public.areas (id) on delete restrict,
  gender text not null default 'any' check (gender in ('boys', 'girls', 'any')),
  furnishing text not null check (furnishing in ('unfurnished', 'semi', 'full')),
  -- Null means the whole place is let as one unit.
  sharing text check (sharing in ('single', 'double', 'triple')),
  amenities text[] not null default '{}' check (cardinality(amenities) <= 30),
  house_rules text not null default '' check (char_length(house_rules) <= 2000),
  available_from date,
  map_url text check (map_url ~ '^https://' and char_length(map_url) <= 1000),
  -- Ordered [{ "path": "<listing id>/<file>.jpg", "width": 1600, "height": 1200 }]; first is the cover.
  photos jsonb not null default '[]' check (jsonb_typeof(photos) = 'array' and jsonb_array_length(photos) <= 20),
  is_available boolean not null default true,
  is_featured boolean not null default false,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.listing_colleges (
  listing_id uuid not null references public.listings (id) on delete cascade,
  college_id uuid not null references public.colleges (id) on delete cascade,
  distance_km numeric(4, 1) not null check (distance_km >= 0 and distance_km <= 100),
  primary key (listing_id, college_id)
);

create index listings_browse_newest on public.listings (created_at desc) where is_published and is_available;
create index listings_browse_rent on public.listings (rent) where is_published and is_available;
create index listings_area on public.listings (area_id);
create index listing_colleges_near on public.listing_colleges (college_id, distance_km);

create function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger listings_touch before update on public.listings
  for each row execute function private.touch_updated_at();
create trigger settings_touch before update on public.settings
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Privileges, then row level security. Both have to allow an action.
-- ---------------------------------------------------------------------------
revoke all on public.admins, public.settings, public.colleges, public.areas,
  public.listings, public.listing_colleges from anon, authenticated;

grant select on public.settings, public.colleges, public.areas,
  public.listings, public.listing_colleges to anon, authenticated;
grant select on public.admins to authenticated;
grant insert, update, delete on public.colleges, public.areas,
  public.listings, public.listing_colleges to authenticated;
grant update on public.settings to authenticated;

alter table public.admins enable row level security;
alter table public.settings enable row level security;
alter table public.colleges enable row level security;
alter table public.areas enable row level security;
alter table public.listings enable row level security;
alter table public.listing_colleges enable row level security;

create policy "Users can see their own admin row" on public.admins
  for select to authenticated using (user_id = (select auth.uid()));

create policy "Public reads settings" on public.settings
  for select to anon, authenticated using (true);
create policy "Admin updates settings" on public.settings
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "Public reads colleges" on public.colleges
  for select to anon, authenticated using (true);
create policy "Admin writes colleges" on public.colleges
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "Public reads areas" on public.areas
  for select to anon, authenticated using (true);
create policy "Admin writes areas" on public.areas
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "Public reads published listings" on public.listings
  for select to anon, authenticated using (is_published);
create policy "Admin manages listings" on public.listings
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "Public reads distances of published listings" on public.listing_colleges
  for select to anon, authenticated
  using (exists (select 1 from public.listings l where l.id = listing_id and l.is_published));
create policy "Admin manages distances" on public.listing_colleges
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- Save a listing and its college distances in one transaction.
-- SECURITY INVOKER: the policies above still decide who may write.
-- ---------------------------------------------------------------------------
create function public.save_listing(p_id uuid, p_listing jsonb, p_distances jsonb)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  r public.listings := jsonb_populate_record(null::public.listings, p_listing);
  v_slug text;
begin
  insert into public.listings as l (
    id, slug, title, description, type, rent, deposit, area_id, gender, furnishing, sharing,
    amenities, house_rules, available_from, map_url, photos, is_available, is_featured, is_published
  ) values (
    p_id, r.slug, r.title, r.description, r.type, r.rent, r.deposit, r.area_id, r.gender, r.furnishing, r.sharing,
    r.amenities, r.house_rules, r.available_from, r.map_url, r.photos, r.is_available, r.is_featured, r.is_published
  )
  -- The slug is kept on edit so links already shared on WhatsApp keep working.
  on conflict (id) do update set
    title = excluded.title, description = excluded.description, type = excluded.type,
    rent = excluded.rent, deposit = excluded.deposit, area_id = excluded.area_id,
    gender = excluded.gender, furnishing = excluded.furnishing, sharing = excluded.sharing,
    amenities = excluded.amenities, house_rules = excluded.house_rules,
    available_from = excluded.available_from, map_url = excluded.map_url, photos = excluded.photos,
    is_available = excluded.is_available, is_featured = excluded.is_featured, is_published = excluded.is_published
  returning l.slug into v_slug;

  delete from public.listing_colleges where listing_id = p_id;
  insert into public.listing_colleges (listing_id, college_id, distance_km)
  select p_id, (d ->> 'college_id')::uuid, (d ->> 'distance_km')::numeric
  from jsonb_array_elements(p_distances) d;

  return v_slug;
end;
$$;

revoke all on function public.save_listing(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.save_listing(uuid, jsonb, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- Storage. The bucket is private: photos are readable only while their listing
-- is published. Files live at <listing id>/<random>.jpg.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-photos', 'listing-photos', false, 5242880, array['image/jpeg'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Public reads photos of published listings" on storage.objects
  for select to anon, authenticated
  using (
    bucket_id = 'listing-photos'
    and exists (
      select 1 from public.listings l
      where l.id::text = (storage.foldername(name))[1] and l.is_published
    )
  );
create policy "Admin reads all photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'listing-photos' and (select private.is_admin()));
create policy "Admin uploads photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'listing-photos' and (select private.is_admin()));
create policy "Admin updates photos" on storage.objects
  for update to authenticated
  using (bucket_id = 'listing-photos' and (select private.is_admin()))
  with check (bucket_id = 'listing-photos' and (select private.is_admin()));
create policy "Admin deletes photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'listing-photos' and (select private.is_admin()));

-- ---------------------------------------------------------------------------
-- Starting content. All of it can be edited in /admin/settings.
-- ---------------------------------------------------------------------------
insert into public.settings (site_name, message_template, general_message) values (
  'Student Rentals',
  'Hi! I''m interested in this place: {title}, {area}, ₹{rent}/month. Is it still available? I''d like to know more and schedule a visit. {url}',
  'Hi! I''m looking for a place to stay near my college in Kharar. Can you help me find one?'
);

insert into public.colleges (slug, short_name, name, sort_order) values
  ('cu', 'CU', 'Chandigarh University', 1),
  ('sgc', 'SGC', 'SGC', 2),
  ('rbu', 'RBU', 'Rayat Bahra University', 3);

insert into public.areas (name, sort_order) values
  ('Gharuan', 1), ('Sunny Enclave', 2), ('Kharar Bus Stand', 3), ('Landran Road', 4),
  ('Santemajra', 5), ('Gillco Valley', 6), ('Shivjot Enclave', 7), ('Khanpur', 8);
