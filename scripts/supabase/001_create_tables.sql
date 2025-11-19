-- 001_create_tables.sql
-- Create core application tables for OSNW Clothing

-- Enable uuid extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- Products
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text,
  description text,
  price numeric(10,2) not null default 0,
  metadata jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Orders
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  status text not null default 'pending',
  total numeric(10,2) not null default 0,
  items jsonb not null,
  discount_id uuid references public.discounts(id),
  paystack_reference text,
  created_at timestamptz default now()
);

-- Discounts
create table if not exists public.discounts (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  value numeric(10,2) not null,
  type text not null default 'fixed', -- 'fixed' or 'percent'
  expires_at timestamptz,
  active boolean default true,
  created_at timestamptz default now()
);

-- Contact messages
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text,
  email text,
  message text,
  created_at timestamptz default now()
);

-- Newsletter subscribers
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  confirmed boolean default false,
  created_at timestamptz default now()
);

-- User roles (admin roles)
create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'customer',
  created_at timestamptz default now()
);

-- Limited drops
create table if not exists public.limited_drops (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  release_at timestamptz,
  end_at timestamptz,
  active boolean default false,
  created_at timestamptz default now()
);

-- Limited drop products
create table if not exists public.limited_drop_products (
  drop_id uuid references public.limited_drops(id) on delete cascade,
  product_id uuid references public.products(id) on delete cascade,
  units_produced integer not null default 0,
  units_left integer not null default 0,
  primary key (drop_id, product_id)
);
