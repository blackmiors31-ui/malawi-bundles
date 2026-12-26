-- Optional extension tables for later approved platform modules.
-- Financial records remain server-written; these tables do not activate a service.
create table if not exists public.family_groups(id uuid primary key default gen_random_uuid(),owner_id uuid not null references public.profiles(id),group_name text not null,created_at timestamptz not null default now());
create table if not exists public.family_members(id uuid primary key default gen_random_uuid(),group_id uuid not null references public.family_groups(id) on delete cascade,member_user_id uuid references public.profiles(id),display_name text not null,phone text,relationship_label text,created_at timestamptz not null default now());
create table if not exists public.scheduled_payments(id uuid primary key default gen_random_uuid(),customer_id uuid not null references public.profiles(id),service_type text not null,service_reference text not null,amount_mwk bigint not null check(amount_mwk>0),schedule_rule text not null,status text not null default 'paused' check(status in('paused','active','cancelled')),next_run_at timestamptz,created_at timestamptz not null default now());
create table if not exists public.reward_campaigns(id uuid primary key default gen_random_uuid(),name text not null,description text not null default '',starts_at timestamptz not null,ends_at timestamptz not null,qualifying_rule jsonb not null default '{}'::jsonb,prize_configuration jsonb not null default '[]'::jsonb,is_active boolean not null default false,created_at timestamptz not null default now(),check(ends_at>starts_at));
create table if not exists public.reward_entries(id uuid primary key default gen_random_uuid(),campaign_id uuid not null references public.reward_campaigns(id),customer_id uuid not null references public.profiles(id),entry_type text not null check(entry_type in('spin','referral','purchase')),result jsonb not null default '{}'::jsonb,selected_prize text,created_at timestamptz not null default now());
create table if not exists public.referrals(id uuid primary key default gen_random_uuid(),referrer_id uuid not null references public.profiles(id),referred_user_id uuid references public.profiles(id),referral_code text not null unique,status text not null default 'pending' check(status in('pending','qualified','rewarded','rejected')),qualified_at timestamptz,created_at timestamptz not null default now());
create table if not exists public.merchant_payment_requests(id uuid primary key default gen_random_uuid(),merchant_id uuid not null references public.merchants(id),request_reference text not null unique,amount_mwk bigint not null check(amount_mwk>0),currency text not null default 'MWK',status text not null default 'pending' check(status in('pending','paid','expired','cancelled','reversed')),provider_reference text unique,expires_at timestamptz,created_at timestamptz not null default now());
create table if not exists public.merchant_transactions(id uuid primary key default gen_random_uuid(),merchant_id uuid not null references public.merchants(id),payment_request_id uuid references public.merchant_payment_requests(id),amount_mwk bigint not null check(amount_mwk>0),status text not null,provider_reference text unique,created_at timestamptz not null default now());
create table if not exists public.agent_commissions(id uuid primary key default gen_random_uuid(),agent_id uuid not null references public.agents(id),amount_mwk bigint not null check(amount_mwk>=0),reference text not null unique,status text not null default 'pending' check(status in('pending','approved','paid','reversed')),created_at timestamptz not null default now());
create table if not exists public.virtual_card_tokens(id uuid primary key default gen_random_uuid(),customer_id uuid not null references public.profiles(id),issuer text not null,issuer_card_reference text not null unique,status text not null default 'pending' check(status in('pending','active','frozen','closed')),created_at timestamptz not null default now());
create table if not exists public.reconciliation_runs(id uuid primary key default gen_random_uuid(),provider text not null,period_start timestamptz not null,period_end timestamptz not null,status text not null default 'started',started_by uuid references public.profiles(id),created_at timestamptz not null default now());
create table if not exists public.reconciliation_items(id uuid primary key default gen_random_uuid(),run_id uuid not null references public.reconciliation_runs(id) on delete cascade,internal_reference text,provider_reference text,amount_mwk bigint,match_status text not null check(match_status in('matched','missing_internal','missing_provider','amount_mismatch','duplicate','pending_review')),details jsonb not null default '{}'::jsonb);
create table if not exists public.sms_delivery_logs(id uuid primary key default gen_random_uuid(),customer_id uuid references public.profiles(id),recipient_phone text not null,message_type text not null,provider_reference text unique,status text not null,created_at timestamptz not null default now());

alter table public.family_groups enable row level security;
alter table public.family_members enable row level security;
alter table public.scheduled_payments enable row level security;
alter table public.reward_campaigns enable row level security;
alter table public.reward_entries enable row level security;
alter table public.referrals enable row level security;
alter table public.merchant_payment_requests enable row level security;
alter table public.merchant_transactions enable row level security;
alter table public.agent_commissions enable row level security;
alter table public.virtual_card_tokens enable row level security;
alter table public.reconciliation_runs enable row level security;
alter table public.reconciliation_items enable row level security;
alter table public.sms_delivery_logs enable row level security;

create policy "family_owner_read" on public.family_groups for select to authenticated using(owner_id=auth.uid());
create policy "family_member_read" on public.family_members for select to authenticated using(group_id in(select id from public.family_groups where owner_id=auth.uid()) or member_user_id=auth.uid());
create policy "scheduled_read_own" on public.scheduled_payments for select to authenticated using(customer_id=auth.uid());
create policy "reward_campaigns_active_read" on public.reward_campaigns for select to authenticated using(is_active=true);
create policy "reward_entries_read_own" on public.reward_entries for select to authenticated using(customer_id=auth.uid());
create policy "referrals_read_own" on public.referrals for select to authenticated using(referrer_id=auth.uid() or referred_user_id=auth.uid());
create policy "merchant_requests_read_owner" on public.merchant_payment_requests for select to authenticated using(merchant_id in(select id from public.merchants where owner_id=auth.uid()));
create policy "merchant_transactions_read_owner" on public.merchant_transactions for select to authenticated using(merchant_id in(select id from public.merchants where owner_id=auth.uid()));
create policy "agent_commissions_read_self" on public.agent_commissions for select to authenticated using(agent_id in(select id from public.agents where user_id=auth.uid()));
create policy "virtual_cards_read_own" on public.virtual_card_tokens for select to authenticated using(customer_id=auth.uid());
create policy "sms_logs_read_own" on public.sms_delivery_logs for select to authenticated using(customer_id=auth.uid());

-- Sensitive operations are performed only by trusted server functions/service role.
revoke insert,update,delete on public.family_groups,public.family_members,public.scheduled_payments,public.reward_campaigns,public.reward_entries,public.referrals,public.merchant_payment_requests,public.merchant_transactions,public.agent_commissions,public.virtual_card_tokens,public.reconciliation_runs,public.reconciliation_items,public.sms_delivery_logs from anon,authenticated;
