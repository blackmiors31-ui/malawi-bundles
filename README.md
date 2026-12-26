# Malawi Bundles

Responsive digital-services platform for Malawi.

## Website
- Railway production site: https://malawi-bundles-web-production.up.railway.app/
- GitHub Pages preview: https://blackmiors31-ui.github.io/malawi-bundles/
- Administrator interface preview: https://blackmiors31-ui.github.io/malawi-bundles/admin.html

## Implemented
- Responsive customer website and administrator interface preview.
- Black, charcoal, red, green and white design system.
- Customer email/password sign-up, sign-in, sign-out and password-reset UI using Supabase Auth.
- Supabase database with customer profiles, TNM/Airtel bundle catalogue and order records, payment records, wallet/ledger foundations, notifications, support and advertising structures.
- Row-level security on application tables.
- Server-side Edge Function `create-service-order`, which authenticates a customer and creates an unpaid bundle-order request with idempotency protection.
- Customer bundle catalogue reads from the active Supabase catalogue. The order form is connected to the Edge Function.
- Railway Node.js static web server with a health endpoint.

## Not yet enabled
- The live bundle catalogue is empty until official TNM/Airtel product records and verified prices are supplied by an authorised distributor or network partner.
- Creating an order request does not charge the customer or deliver a bundle.
- Verified business SMTP is not configured, so public registration confirmation and password-reset email delivery is not production-ready.
- Administrator dashboard remains a visual preview; secure staff sign-in, admin onboarding and live customer/transaction management still need implementation.
- No Airtel Money, TNM Mpamba or bank payment API is connected.
- Wallet funding, deposits, withdrawals, transfers, bill payments, merchant QR, agent network, SMS delivery and live advertising are not enabled.
- No custom domain has been attached.
- Independent penetration testing, backup/restore testing and legal/compliance sign-off remain outstanding.

Do not enter real financial or sensitive personal information into the preview. Do not activate financial services until provider agreements, applicable Malawi regulatory approvals, secure backend controls, reconciliation and independent security testing are complete.

## Backend
See [backend/README.md](backend/README.md) for architecture and outstanding provider setup.
