-- Malawi Bundles: foundational service, order, payment and wallet ledger schema.
-- Apply in the Supabase SQL Editor after reviewing the deployment checklist.
-- This migration deliberately does NOT enable customer-initiated money movement.
-- Privileged writes must be performed by a trusted Edge Function/backend using
-- server-side credentials; never put a service-role key in browser code.

begin;

create extension if not exists pgcrypto;

create table if not exists public.service_catalog (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('TNM', 'AIRTEL', 'OTHER')),
  service_type text not null check (service_type in ('DATA', 'AIRTIME', 'SMS', 'VOICE', 'BILL')),
  name text not null,
  description text,
  amount_mwk numeric(14,2) not null check (amount_mwk >= 0),
  product_code text,
  validity_label text,
  is_active boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, product_code)
);

create table if not exists public.service_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  catalog_item_id uuid references public.service_catalog(id) on delete restrict,
  provider text not null check (provider in ('TNM', 'AIRTEL', 'OTHER')),
  service_type text not null check (service_type in ('DATA', 'AIRTIME', 'SMS', 'VOICE', 'BILL')),
  recipient_msisdn text not null,
  amount_mwk numeric(14,2) not null check (amount_mwk > 0),
  status text not null default 'PENDING'
    check (status in ('PENDING', 'AWAITING_PAYMENT', 'PAID', 'PROCESSING', 'FULFILLED', 'FAILED', 'CANCELLED', 'REFUNDED')),
  provider_reference text,
  idempotency_key text not null unique,
  failure_reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists service_orders_user_created_idx
  on public.service_orders(user_id, created_at desc);
create index if not exists service_orders_status_created_idx
  on public.service_orders(status, created_at desc);

create table if not exists public.payment_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.service_orders(id) on delete restrict,
  user_id uuid references auth.users(id) on delete restrict,
  provider text not null check (provider in ('AIRTEL_MONEY', 'TNM_MPAMBA', 'BANK', 'OTHER')),
  provider_event_id text,
  event_type text not null,
  amount_mwk numeric(14,2) check (amount_mwk is null or amount_mwk >= 0),
  currency char(3) not null default 'MWK' check (currency = 'MWK'),
  verified boolean not null default false,
  payload jsonb not null default '{}'::jsonb,
  received_at timestamptz not null default now(),
  unique (provider, provider_event_id)
);

create index if not exists payment_events_order_idx on public.payment_events(order_id);
create index if not exists payment_events_user_idx on public.payment_events(user_id, received_at desc);

create table if not exists public.wallet_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  currency char(3) not null default 'MWK' check (currency = 'MWK'),
  status text not null default 'PENDING_REVIEW'
    check (status in ('PENDING_REVIEW', 'ACTIVE', 'SUSPENDED', 'CLOSED')),
  created_at timestamptz not null default now(),
  unique (user_id, currency)
);

create table if not exists public.wallet_ledger_transactions (
  id uuid primary key default gen_random_uuid(),
  transaction_type text not null
    check (transaction_type in ('DEPOSIT', 'WITHDRAWAL', 'TRANSFER', 'PURCHASE', 'REFUND', 'ADJUSTMENT')),
  status text not null default 'PENDING'
    check (status in ('PENDING', 'POSTED', 'REVERSED', 'FAILED')),
  idempotency_key text not null unique,
  external_reference text,
  description text,
  created_by uuid references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  posted_at timestamptz
);

create table if not exists public.wallet_ledger_entries (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.wallet_ledger_transactions(id) on delete restrict,
  wallet_account_id uuid not null references public.wallet_accounts(id) on delete restrict,
  entry_type text not null check (entry_type in ('DEBIT', 'CREDIT')),
  amount_mwk numeric(14,2) not null check (amount_mwk > 0),
  created_at timestamptz not null default now()
);

create index if not exists wallet_accounts_user_idx on public.wallet_accounts(user_id);
create index if not exists wallet_entries_account_created_idx
  on public.wallet_ledger_entries(wallet_account_id, created_at desc);
create index if not exists wallet_entries_transaction_idx
  on public.wallet_ledger_entries(transaction_id);

-- Customer sessions can view only their own orders and wallet account/ledger history.
-- All financial writes remain server-side until provider verification and controls exist.
alter table public.service_catalog enable row level security;
alter table public.service_orders enable row level security;
alter table public.payment_events enable row level security;
alter table public.wallet_accounts enable row level security;
alter table public.wallet_ledger_transactions enable row level security;
alter table public.wallet_ledger_entries enable row level security;

drop policy if exists "Active catalog is readable" on public.service_catalog;
create policy "Active catalog is readable"
  on public.service_catalog for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "Users can read their own orders" on public.service_orders;
create policy "Users can read their own orders"
  on public.service_orders for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can read their own payment events" on public.payment_events;
create policy "Users can read their own payment events"
  on public.payment_events for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can read their own wallet accounts" on public.wallet_accounts;
create policy "Users can read their own wallet accounts"
  on public.wallet_accounts for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can read their own ledger transactions" on public.wallet_ledger_transactions;
create policy "Users can read their own ledger transactions"
  on public.wallet_ledger_transactions for select
  to authenticated
  using (
    exists (
      select 1
      from public.wallet_ledger_entries e
      join public.wallet_accounts a on a.id = e.wallet_account_id
      where e.transaction_id = wallet_ledger_transactions.id
        and a.user_id = auth.uid()
    )
  );

drop policy if exists "Users can read their own ledger entries" on public.wallet_ledger_entries;
create policy "Users can read their own ledger entries"
  on public.wallet_ledger_entries for select
  to authenticated
  using (
    exists (
      select 1 from public.wallet_accounts a
      where a.id = wallet_ledger_entries.wallet_account_id
        and a.user_id = auth.uid()
    )
  );

-- No INSERT/UPDATE/DELETE customer policies are intentionally created.
-- Service-role backend operations bypass RLS and must validate callbacks,
-- ownership, idempotency, balanced postings, and transaction state transitions.

commit();
