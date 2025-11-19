-- 002_rls_policies.sql
-- Row Level Security policies for public read and order protection

-- Enable RLS where appropriate
alter table if exists public.products enable row level security;
alter table if exists public.limited_drops enable row level security;
alter table if exists public.limited_drop_products enable row level security;
alter table if exists public.orders enable row level security;
alter table if exists public.newsletter_subscribers enable row level security;

-- Allow public (anon) to SELECT products
create policy if not exists "anon_select_products" on public.products
  for select using (true);

-- Allow public (anon) to SELECT limited_drops
create policy if not exists "anon_select_limited_drops" on public.limited_drops
  for select using (true);

-- Allow public (anon) to SELECT limited_drop_products
create policy if not exists "anon_select_limited_drop_products" on public.limited_drop_products
  for select using (true);

-- Orders: users can SELECT/INSERT/UPDATE their own orders
create policy if not exists "orders_users_select" on public.orders
  for select using (auth.uid() = user_id);

create policy if not exists "orders_users_insert" on public.orders
  for insert with check (auth.uid() = user_id);

create policy if not exists "orders_users_update" on public.orders
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Newsletter subscribers: allow inserts for anon, restrict select to admin/service
create policy if not exists "newsletter_insert_anon" on public.newsletter_subscribers
  for insert with check (true);

-- For admin-only operations (DELETE/UPDATE listings), rely on service role or admin role checks
-- Recommend creating stored procedures / RPCs that are executed by a service role for admin tasks.
