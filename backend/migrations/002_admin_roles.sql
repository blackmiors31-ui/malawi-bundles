-- Malawi Bundles: administrator role registry and read-only operational access.
-- Assign the first super_admin manually in Supabase SQL Editor after verifying the user UUID.
begin;

create table if not exists public.admin_user_roles (
  user_id uuid primary key references auth.users(id) on delete restrict,
  role text not null check (role in ('support', 'operations', 'finance', 'admin', 'super_admin')),
  granted_by uuid references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);
alter table public.admin_user_roles enable row level security;

drop policy if exists "Users can read their own admin role" on public.admin_user_roles;
create policy "Users can read their own admin role"
  on public.admin_user_roles for select to authenticated
  using (auth.uid() = user_id);

-- Admin access is read-only from the browser. Privileged mutations remain server-side.
drop policy if exists "Admins can read all orders" on public.service_orders;
create policy "Admins can read all orders"
  on public.service_orders for select to authenticated
  using (exists (
    select 1 from public.admin_user_roles r
    where r.user_id = auth.uid() and r.role in ('operations','finance','admin','super_admin')
  ));

drop policy if exists "Admins can read all payment events" on public.payment_events;
create policy "Admins can read all payment events"
  on public.payment_events for select to authenticated
  using (exists (
    select 1 from public.admin_user_roles r
    where r.user_id = auth.uid() and r.role in ('finance','admin','super_admin')
  ));

drop policy if exists "Admins can read all wallet accounts" on public.wallet_accounts;
create policy "Admins can read all wallet accounts"
  on public.wallet_accounts for select to authenticated
  using (exists (
    select 1 from public.admin_user_roles r
    where r.user_id = auth.uid() and r.role in ('finance','admin','super_admin')
  ));

drop policy if exists "Admins can read all ledger transactions" on public.wallet_ledger_transactions;
create policy "Admins can read all ledger transactions"
  on public.wallet_ledger_transactions for select to authenticated
  using (exists (
    select 1 from public.admin_user_roles r
    where r.user_id = auth.uid() and r.role in ('finance','admin','super_admin')
  ));

drop policy if exists "Admins can read all ledger entries" on public.wallet_ledger_entries;
create policy "Admins can read all ledger entries"
  on public.wallet_ledger_entries for select to authenticated
  using (exists (
    select 1 from public.admin_user_roles r
    where r.user_id = auth.uid() and r.role in ('finance','admin','super_admin')
  ));

commit();

-- Bootstrap only after verifying the intended account:
-- insert into public.admin_user_roles (user_id, role)
-- values ('REPLACE-WITH-VERIFIED-AUTH-USER-UUID', 'super_admin');
