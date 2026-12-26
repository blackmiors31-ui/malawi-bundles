-- Malawi Bundles initial Supabase/PostgreSQL schema.
-- Review before applying. Never expose service-role keys in browser code.
create extension if not exists pgcrypto;
create table if not exists public.profiles(id uuid primary key references auth.users(id) on delete cascade,full_name text not null default '',phone text,preferred_language text not null default 'en' check(preferred_language in('en','ny')),account_status text not null default 'pending_verification' check(account_status in('pending_verification','active','suspended','closed')),created_at timestamptz not null default now(),updated_at timestamptz not null default now());
-- Automatically create a minimal profile after Supabase Auth registration.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles(id,full_name,phone)
  values(new.id,coalesce(new.raw_user_meta_data->>'full_name',''),nullif(new.raw_user_meta_data->>'phone',''))
  on conflict(id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create table if not exists public.bundles(id uuid primary key default gen_random_uuid(),network text not null check(network in('Airtel','TNM')),category text not null,official_name text not null,allowance text not null,validity text not null,price_mwk bigint not null check(price_mwk>=0),supplier_cost_mwk bigint check(supplier_cost_mwk>=0),supplier_reference text,is_active boolean not null default false,verified_at timestamptz,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table if not exists public.orders(id uuid primary key default gen_random_uuid(),customer_id uuid not null references public.profiles(id),bundle_id uuid references public.bundles(id),network text not null check(network in('Airtel','TNM')),bundle_name text not null,allowance text not null,validity text not null,recipient_phone text not null,amount_mwk bigint not null check(amount_mwk>0),status text not null default 'pending_payment' check(status in('pending_payment','payment_confirmed','processing','success','failed','refund_processing','refunded')),supplier_reference text,provider_reference text,delivery_reference text,delivered_at timestamptz,expires_at timestamptz,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table if not exists public.payments(id uuid primary key default gen_random_uuid(),order_id uuid not null references public.orders(id),customer_id uuid not null references public.profiles(id),provider text not null,provider_reference text unique,amount_mwk bigint not null check(amount_mwk>0),status text not null default 'pending' check(status in('pending','confirmed','failed','reversed','refunded')),verified_at timestamptz,created_at timestamptz not null default now());
create table if not exists public.favourites(id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id) on delete cascade,bundle_id uuid references public.bundles(id) on delete set null,network text not null,bundle_name text not null,created_at timestamptz not null default now(),unique(user_id,network,bundle_name));
create table if not exists public.beneficiaries(id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id) on delete cascade,display_name text not null,phone text not null,network text,created_at timestamptz not null default now());
create table if not exists public.notifications(id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id) on delete cascade,title text not null,message text not null,read_at timestamptz,created_at timestamptz not null default now());
create table if not exists public.support_tickets(id uuid primary key default gen_random_uuid(),customer_id uuid not null references public.profiles(id),topic text not null,message text not null check(char_length(message) between 1 and 2000),status text not null default 'open' check(status in('open','in_progress','resolved','closed')),assigned_admin uuid references public.profiles(id),created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table if not exists public.wallet_accounts(id uuid primary key default gen_random_uuid(),customer_id uuid not null unique references public.profiles(id),currency text not null default 'MWK' check(currency='MWK'),status text not null default 'pending_activation' check(status in('pending_activation','active','frozen','closed')),created_at timestamptz not null default now());
create table if not exists public.wallet_ledger(id uuid primary key default gen_random_uuid(),wallet_id uuid not null references public.wallet_accounts(id),entry_type text not null,amount_mwk bigint not null check(amount_mwk>0),direction text not null check(direction in('credit','debit')),reference text not null unique,description text not null default '',created_at timestamptz not null default now());
create table if not exists public.money_transfers(id uuid primary key default gen_random_uuid(),sender_id uuid not null references public.profiles(id),recipient_reference text not null,amount_mwk bigint not null check(amount_mwk>0),fee_mwk bigint not null default 0 check(fee_mwk>=0),status text not null default 'pending',provider_reference text unique,created_at timestamptz not null default now());
create table if not exists public.bill_payments(id uuid primary key default gen_random_uuid(),customer_id uuid not null references public.profiles(id),biller text not null,account_reference text not null,amount_mwk bigint not null check(amount_mwk>0),status text not null default 'pending',provider_reference text unique,created_at timestamptz not null default now());
create table if not exists public.merchants(id uuid primary key default gen_random_uuid(),owner_id uuid not null references public.profiles(id),business_name text not null,verification_status text not null default 'pending',created_at timestamptz not null default now());
create table if not exists public.agents(id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id),agent_code text not null unique,verification_status text not null default 'pending',created_at timestamptz not null default now());
create table if not exists public.reward_ledger(id uuid primary key default gen_random_uuid(),customer_id uuid not null references public.profiles(id),points bigint not null,reason text not null,reference text not null unique,created_at timestamptz not null default now());
create table if not exists public.advertising_campaigns(id uuid primary key default gen_random_uuid(),advertiser_id uuid references public.profiles(id),package_name text not null default 'Standard',duration_days integer not null default 7 check(duration_days>0),price_mwk bigint not null default 50000 check(price_mwk>0),payment_status text not null default 'pending',approval_status text not null default 'pending',starts_at timestamptz,ends_at timestamptz,created_at timestamptz not null default now());
create table if not exists public.audit_logs(id uuid primary key default gen_random_uuid(),actor_id uuid references public.profiles(id),action text not null,target_type text not null,target_id text,reason text,metadata jsonb not null default '{}'::jsonb,created_at timestamptz not null default now());
create index if not exists orders_customer_created_idx on public.orders(customer_id,created_at desc);
create index if not exists payments_order_idx on public.payments(order_id);
create index if not exists support_tickets_status_idx on public.support_tickets(status,created_at desc);
alter table public.profiles enable row level security;alter table public.bundles enable row level security;alter table public.orders enable row level security;alter table public.payments enable row level security;alter table public.favourites enable row level security;alter table public.beneficiaries enable row level security;alter table public.notifications enable row level security;alter table public.support_tickets enable row level security;alter table public.wallet_accounts enable row level security;alter table public.wallet_ledger enable row level security;alter table public.money_transfers enable row level security;alter table public.bill_payments enable row level security;alter table public.merchants enable row level security;alter table public.agents enable row level security;alter table public.reward_ledger enable row level security;alter table public.advertising_campaigns enable row level security;alter table public.audit_logs enable row level security;
create policy "profile_select_own" on public.profiles for select to authenticated using(id=auth.uid());
create policy "profile_insert_own" on public.profiles for insert to authenticated with check(id=auth.uid());
create policy "profile_update_own" on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());
grant select on public.profiles to authenticated;grant insert(id,full_name,phone,preferred_language) on public.profiles to authenticated;grant update(full_name,phone,preferred_language) on public.profiles to authenticated;
create policy "active_catalogue_read" on public.bundles for select to anon,authenticated using(is_active=true);grant select on public.bundles to anon,authenticated;
create policy "orders_read_own" on public.orders for select to authenticated using(customer_id=auth.uid());
create policy "payments_read_own" on public.payments for select to authenticated using(customer_id=auth.uid());
create policy "favourites_manage_own" on public.favourites for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy "beneficiaries_manage_own" on public.beneficiaries for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy "notifications_read_own" on public.notifications for select to authenticated using(user_id=auth.uid());
create policy "tickets_read_own" on public.support_tickets for select to authenticated using(customer_id=auth.uid());
create policy "tickets_create_own" on public.support_tickets for insert to authenticated with check(customer_id=auth.uid());
create policy "wallet_read_own" on public.wallet_accounts for select to authenticated using(customer_id=auth.uid());
create policy "wallet_ledger_read_own" on public.wallet_ledger for select to authenticated using(wallet_id in(select id from public.wallet_accounts where customer_id=auth.uid()));
create policy "transfers_read_own" on public.money_transfers for select to authenticated using(sender_id=auth.uid());
create policy "bill_payments_read_own" on public.bill_payments for select to authenticated using(customer_id=auth.uid());
create policy "merchant_read_owner" on public.merchants for select to authenticated using(owner_id=auth.uid());
create policy "agent_read_self" on public.agents for select to authenticated using(user_id=auth.uid());
create policy "rewards_read_own" on public.reward_ledger for select to authenticated using(customer_id=auth.uid());
create policy "campaign_read_own" on public.advertising_campaigns for select to authenticated using(advertiser_id=auth.uid());
create policy "admin_read_profiles" on public.profiles for select to authenticated using(coalesce(auth.jwt()->'app_metadata'->>'role','') in('super_admin','finance_admin','support_admin','bundle_manager','marketing_admin','technical_admin'));
create policy "admin_read_orders" on public.orders for select to authenticated using(coalesce(auth.jwt()->'app_metadata'->>'role','') in('super_admin','finance_admin','support_admin','bundle_manager','technical_admin'));
create policy "admin_read_payments" on public.payments for select to authenticated using(coalesce(auth.jwt()->'app_metadata'->>'role','') in('super_admin','finance_admin','technical_admin'));
create policy "admin_manage_catalogue" on public.bundles for all to authenticated using(coalesce(auth.jwt()->'app_metadata'->>'role','') in('super_admin','bundle_manager')) with check(coalesce(auth.jwt()->'app_metadata'->>'role','') in('super_admin','bundle_manager'));
create policy "admin_manage_support" on public.support_tickets for all to authenticated using(coalesce(auth.jwt()->'app_metadata'->>'role','') in('super_admin','support_admin')) with check(coalesce(auth.jwt()->'app_metadata'->>'role','') in('super_admin','support_admin'));
create policy "admin_read_audit" on public.audit_logs for select to authenticated using(coalesce(auth.jwt()->'app_metadata'->>'role','') in('super_admin','technical_admin'));
create policy "admin_read_ledger" on public.wallet_ledger for select to authenticated using(coalesce(auth.jwt()->'app_metadata'->>'role','') in('super_admin','finance_admin'));
revoke insert,update,delete on public.orders,public.payments,public.wallet_accounts,public.wallet_ledger,public.money_transfers,public.bill_payments,public.reward_ledger,public.audit_logs from anon,authenticated;
