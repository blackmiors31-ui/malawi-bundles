# Malawi Bundles — Phase One implementation notes

## Delivered in this commit
- Reworked customer landing page in professional English.
- Six top-level rounded-square navigation icons with centred white symbols.
- Unified five-colour palette: black, charcoal, red, green and white.
- Administrator appearance controls with independent 0–100% intensity sliders, immediate preview, save-to-browser and reset.
- Responsive customer and administrator layouts.
- Explicit status labels where integrations are not yet connected; no fabricated customer, payment, wallet or revenue data.
- Customer sign-in is intentionally a non-collecting preview until secure server-side authentication exists.

## Not yet implemented
This repository is a static front-end. It does not yet contain a production database, account registration, authentication, OTP delivery, payment processing, wallet ledger, supplier fulfilment, SMS delivery, financial reconciliation or regulated money movement.

## Recommended backend foundation
Use a managed PostgreSQL database and a server-side API. Suggested initial entities:
- users, user_profiles, verified_contacts, sessions, mfa_factors
- roles, permissions, role_assignments, admin_audit_events
- networks, supplier_connections, bundle_products, bundle_price_versions
- orders, payment_attempts, provider_webhooks, fulfilment_jobs, refunds
- transaction_ledger, wallet_accounts, wallet_entries (double-entry ledger; no arbitrary balance edits)
- beneficiaries, receipts, notifications, support_tickets
- theme_settings, promotions, campaigns

## Security requirements before launch
- Password hashing with Argon2id or bcrypt; never store plaintext passwords or mobile-money PINs.
- Server-side authorization on every private operation; separate customer and administrator roles.
- MFA for privileged administrators, rate limits, CSRF protection, secure cookies, input validation and audit trails.
- Store provider secrets only in server-side secret management, never in browser JavaScript or Git.
- Verify signed payment-provider webhooks and use idempotency keys to prevent duplicate processing.
- Reconcile provider and supplier statements; never mark a payment or bundle delivered based only on a client request or screenshot.
- Encrypt sensitive identity data, apply retention limits and complete Malawi legal/regulatory review before activating financial services.

## Deployment note
The Netlify team's SSO protection is not changed by this front-end commit. GitHub Pages, if enabled, is a public static preview and must not be used to collect real customer information.
