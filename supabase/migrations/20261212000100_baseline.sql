-- Clean project baseline reconstructed from the repository's PostgREST contract.
-- Plain CREATE statements deliberately fail on conflicting existing objects.
create schema pindi_private;
revoke all on schema pindi_private from public;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text check (length(name) <= 120),
  phone text check (length(phone) <= 30),
  role text not null default 'customer' check (role in ('customer','manager','admin','developer')),
  created_at timestamptz not null default now()
);
create unique index profiles_email_key on public.profiles (lower(email));

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  slug text not null unique check (length(slug) between 1 and 160),
  icon text,
  image_url text,
  is_visible boolean not null default true,
  sort_order integer not null default 0
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id),
  slug text not null unique check (length(slug) between 1 and 160),
  name text not null check (length(trim(name)) between 1 and 160),
  price numeric(10,2) not null check (price between 0 and 1000000),
  old_price numeric(10,2) check (old_price between 0 and 1000000),
  rating numeric(2,1) not null default 0 check (rating between 0 and 5),
  review_count int not null default 0 check (review_count >= 0),
  short_description text,
  description text,
  ingredients text[] not null default '{}',
  nutrition jsonb not null default '[]' check (jsonb_typeof(nutrition) = 'array'),
  badges text[] not null default '{}' check (badges <@ array['bestseller','new','spicy','vegetarian','premium']),
  gallery text[] not null default '{}',
  image_url text,
  popular boolean default false,
  recommended boolean default false,
  is_available boolean not null default true
);
create index products_category_idx on public.products (category_id);

create table public.add_ons (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  price numeric(10,2) not null check (price between 0 and 1000000),
  group_name text not null,
  is_active boolean not null default true
);

create table public.promo_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null check (length(trim(code)) between 1 and 64),
  discount_type text not null check (discount_type in ('percent','flat')),
  discount_value numeric(10,2) not null check (
    discount_value between 0.01 and 1000000 and (discount_type <> 'percent' or discount_value <= 100)
  ),
  usage_count int not null default 0 check (usage_count >= 0),
  usage_limit int check (usage_limit >= 1),
  expires_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index promo_codes_code_key on public.promo_codes (upper(trim(code)));

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_id uuid references public.profiles(id) on delete set null,
  customer_name text not null check (length(customer_name) between 1 and 120),
  phone text check (length(phone) <= 30),
  address text check (length(address) <= 500),
  notes text check (length(notes) <= 1000),
  transaction_id text check (length(transaction_id) <= 120),
  promo_code text,
  source text not null check (source in ('online','pos')),
  payment text not null check (payment in ('cod','easypaisa','jazzcash')),
  status text not null default 'pending'
    check (status in ('pending','preparing','baking','out_for_delivery','delivered','cancelled')),
  subtotal numeric(16,2),
  discount numeric(16,2),
  delivery_fee numeric(16,2),
  tax numeric(16,2),
  total numeric(16,2) not null check (total >= 0),
  placed_at timestamptz not null default now(),
  check (subtotal >= 0 and discount between 0 and subtotal and delivery_fee >= 0 and tax >= 0),
  check (total = subtotal - discount + delivery_fee + tax)
);
create index orders_recent_idx on public.orders (placed_at desc, id);
create index orders_customer_recent_idx on public.orders (customer_id, placed_at desc);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  name text not null,
  qty int not null check (qty > 0),
  price numeric(14,2) not null check (price >= 0),
  addons jsonb not null default '[]' check (jsonb_typeof(addons) = 'array')
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  author text not null check (length(trim(author)) between 1 and 120),
  rating int not null check (rating between 1 and 5),
  product_name text check (length(product_name) <= 160),
  body text not null check (length(trim(body)) between 1 and 2500),
  status text not null default 'pending' check (status in ('approved','pending','hidden')),
  featured boolean not null default false,
  created_at timestamptz not null default now()
);
create index reviews_public_recent_idx on public.reviews (created_at desc) where status = 'approved';
create index reviews_public_product_idx on public.reviews (product_name, created_at desc)
  where status = 'approved';

create table public.offers (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 160),
  subtitle text,
  tag text,
  cta text,
  image_url text,
  is_active boolean not null default true,
  sort_order int not null default 0
);

create table public.saved_addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  label text not null check (length(trim(label)) between 1 and 80),
  line text not null check (length(trim(line)) between 1 and 500),
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create index saved_addresses_customer_idx on public.saved_addresses (customer_id, created_at);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text,
  unread boolean not null default true,
  type text not null check (type in ('order','promo','review','news')),
  created_at timestamptz not null default now()
);
create index notifications_customer_idx on public.notifications (customer_id, created_at desc);

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_name text not null,
  action text not null,
  target text not null default '',
  module text not null,
  level text not null check (level in ('info','warning','critical')),
  created_at timestamptz not null default now()
);
create index activity_logs_recent_idx on public.activity_logs (created_at desc);
create index activity_logs_actor_idx on public.activity_logs (actor_id);

create table public.reports (
  id text primary key check (length(id) between 1 and 100),
  type text not null check (length(type) between 1 and 50),
  format text not null check (length(format) between 1 and 30),
  range text not null check (length(range) between 1 and 60),
  status text not null check (status in ('processing','ready','failed')),
  created_by_name text not null,
  created_at timestamptz not null default now()
);
create index reports_recent_idx on public.reports (created_at desc);

-- Remove Supabase's default grants on new public tables and enable RLS before
-- selectively exposing operations in the access migration.
do $$
declare relation text;
begin
  foreach relation in array array[
    'profiles','categories','products','add_ons','promo_codes','orders','order_items',
    'reviews','offers','saved_addresses','notifications','activity_logs','reports'
  ] loop
    execute format('revoke all on public.%I from public, anon, authenticated', relation);
    execute format('alter table public.%I enable row level security', relation);
  end loop;
end
$$;
