# Backend implementation

## Current foundation
- Supabase Auth is used for customer email/password authentication.
- Migration `migrations/001_financial_foundation.sql` creates service catalogue, orders, payment event, wallet and ledger tables with row-level security.
- Migration `migrations/002_admin_roles.sql` adds a role registry and read-only operational visibility for authorised staff.
- Edge Function `functions/create-service-order/index.ts` creates an authenticated, unpaid order draft from an active catalogue item. It does not charge money or trigger network fulfilment.

## Apply migrations
In the Supabase Dashboard for the project, open SQL Editor and run the migration files in numeric order:
1. `migrations/001_financial_foundation.sql`
2. `migrations/002_admin_roles.sql`

Do not apply against a production database without reviewing the SQL and taking a backup first.

## Deploy the Edge Function
Install the Supabase CLI and link the project, then deploy:
```sh
supabase link --project-ref tjiupqrgewhxihksfilv
supabase functions deploy create-service-order
```
The function uses the platform-provided `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` secrets at runtime. Never add the service-role key to browser code, Git, or client-visible configuration. Set `ALLOWED_ORIGIN` to the exact production website origin before launch.

## Admin bootstrap
After a verified administrator has registered and confirmed their email, obtain that user's UUID from Supabase Auth and run the commented bootstrap statement at the end of migration 002 with the exact UUID. Do not make every registered user an administrator.

## Still required before live services
- Configure verified business SMTP and test registration, confirmation and password reset.
- Set up the first verified administrator and implement an authenticated admin application.
- Obtain authorised TNM/Airtel reseller API access, product catalogue, pricing, order and fulfilment credentials.
- Obtain Airtel Money, TNM Mpamba and/or bank merchant API agreements and credentials; implement signed callbacks, reconciliation and refunds.
- Obtain applicable Malawi legal and regulatory approvals before enabling wallets, deposits, withdrawals, transfers or holding customer funds.
- Complete threat modelling, penetration testing, backup/restore tests and production monitoring.
