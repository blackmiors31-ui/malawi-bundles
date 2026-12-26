-- Applied to the connected Supabase project on 2026-12-26.
-- Admin role assignment is performed only by the trusted project owner.
drop policy if exists "Admins can read own membership" on public.admin_memberships;
create policy "Admins can read own membership"
on public.admin_memberships for select to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Authorised staff can read customer profiles" on public.profiles;
create policy "Authorised staff can read customer profiles"
on public.profiles for select to authenticated
using (exists (
  select 1 from public.admin_memberships m
  where m.user_id = (select auth.uid()) and m.active = true
    and m.role in ('super_admin','support_admin','technical_admin')
));

drop policy if exists "Authorised staff can read bundle orders" on public.bundle_orders;
create policy "Authorised staff can read bundle orders"
on public.bundle_orders for select to authenticated
using (exists (
  select 1 from public.admin_memberships m
  where m.user_id = (select auth.uid()) and m.active = true
    and m.role in ('super_admin','bundle_manager','support_admin','finance_admin','technical_admin')
));

drop policy if exists "Finance staff can read payment transactions" on public.payment_transactions;
create policy "Finance staff can read payment transactions"
on public.payment_transactions for select to authenticated
using (exists (
  select 1 from public.admin_memberships m
  where m.user_id = (select auth.uid()) and m.active = true
    and m.role in ('super_admin','finance_admin')
));

drop policy if exists "Support staff can read support tickets" on public.support_tickets;
create policy "Support staff can read support tickets"
on public.support_tickets for select to authenticated
using (exists (
  select 1 from public.admin_memberships m
  where m.user_id = (select auth.uid()) and m.active = true
    and m.role in ('super_admin','support_admin')
));
