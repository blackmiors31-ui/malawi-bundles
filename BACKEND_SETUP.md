# Malawi Bundles — backend and launch checklist

## Included in this development branch
- Existing Malawi Bundles catalogue and original branding retained.
- Six main navigation icons and five-colour design.
- Customer portal: profile, transaction history, favourites, recipients, wallet, transfers, bills, rewards and support.
- Restricted admin portal: overview, customers, catalogue, transactions, finance, advertising, support, security and reports.
- Supabase authentication wiring and public configuration placeholder.
- PostgreSQL schema with row-level security and protected financial tables.

## Not activated
No payment, Airtel/TNM reseller, bank, mobile-money, SMS or biller credentials are present. No real purchase, payment, wallet balance, transfer, bill payment, reward prize, refund or delivery is simulated. Regulated services stay disabled until authorised providers and applicable Malawi approvals are secured.

## Supabase setup
1. Create a Supabase project for Malawi Bundles.
2. Review and apply supabase/schema.sql in the SQL editor.
3. Configure Auth email verification, password recovery and allowed redirect URLs.
4. Put only the Supabase project URL and public anon key in js/supabase-config.js. Never put a service-role key or provider secret in browser code.
5. Assign administrator roles only through a trusted server-side process using Auth app_metadata. Users must never set their own roles.
6. Test row-level security with separate customer accounts and each administrator role.

## Required provider integrations
- Airtel and TNM authorised reseller APIs for catalogue, order submission, delivery confirmation and expiry data.
- Airtel Money, TNM Mpamba, participating banks or licensed payment provider. Verify callbacks server-side and make them idempotent.
- Approved SMS gateway for receipts and expiry reminders.
- Licensed/authorised wallet, transfer, withdrawal, deposit and bill-payment providers, where applicable.
- Verified advertising payments before campaign approval.

## Order lifecycle
pending_payment → payment_confirmed → processing → success.
Failure states: failed, refund_processing, refunded.
Payment confirmation and bundle delivery are separate checks. If payment succeeds but delivery fails, use the provider-approved reversal/refund process. Screenshots are not proof of payment.

## Security
Never store plaintext passwords or mobile-money PINs. Never expose service-role keys or provider secrets in browser code. Require administrator MFA, server-side validation, idempotency, rate limits and audit logs. Wallet ledger entries must be append-only and server-written. Reconcile platform records against provider statements. Complete privacy notice, terms, refund policy, retention and incident response before launch.

## Deployment status
The secure admin page is admin-secure.html; the original admin.html visual preview has been retained. This work remains on feature/platform-foundation. It has not been merged to main, deployed or published. Review and test first; later publication requires the user's explicit approval.
