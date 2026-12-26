# Malawi Bundles backend

## Connected services
- Supabase project: `tjiupqrgewhxihksfilv` (EU Central).
- Supabase Auth is used for customer email/password authentication.
- The deployed `create-service-order` Edge Function requires a valid customer JWT and creates an unpaid row in `public.bundle_orders` from an active `public.bundle_catalog` item.
- Railway serves the customer website from the connected GitHub repository.

## Order API safety
The order function:
- validates the signed-in user, Malawi mobile number, active catalogue item and idempotency key;
- creates only an `awaiting_payment` order draft;
- never charges a customer, sends money or triggers TNM/Airtel fulfilment;
- uses server-side Supabase credentials only and allows the approved GitHub Pages and Railway website origins.

## Important database note
The connected Supabase project already contains the application's `bundle_catalog`, `bundle_orders`, `payment_transactions`, wallet and related platform tables. The deployed function is aligned with that live schema. The separate example migrations in this repository describe a newer financial foundation and must not be blindly applied to the existing project because they introduce overlapping table designs. Review and reconcile schema changes before applying them.

## Required before real customer transactions
1. Configure a verified business SMTP sender in Supabase Auth and test confirmation and password-reset emails.
2. Publish an accurate TNM/Airtel catalogue only after obtaining authorised supplier access, official product codes, prices and validity information.
3. Obtain Airtel Money, TNM Mpamba and/or bank merchant agreements and credentials. Implement signed payment callbacks, idempotency, reconciliation, refunds and fraud controls.
4. Complete the authenticated admin application, verified staff onboarding and audit logging. Do not promote ordinary customer accounts to admin.
5. Obtain applicable Malawi legal and regulatory approvals before enabling wallets, deposits, withdrawals, transfers or holding customer funds.
6. Complete threat modelling, independent penetration testing, backup/restore testing and production monitoring.

Never add a Supabase service-role/secret key or provider credentials to browser code, Git or chat. Store backend credentials only in the relevant provider's secret manager.
