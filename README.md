# Malawi Bundles

Responsive digital-services platform for Malawi.

## Live preview
- Customer website: https://blackmiors31-ui.github.io/malawi-bundles/
- Administrator interface preview: https://blackmiors31-ui.github.io/malawi-bundles/admin.html

## Repository status
The repository contains the customer-facing interface, appearance controls, Supabase customer authentication wiring, and an initial PostgreSQL schema plus a server-side unpaid order-draft function.

### Implemented in source
- Responsive customer landing page and administrator interface preview.
- Black, charcoal, red, green and white design system.
- Independent 0–100% appearance intensity controls with local preview/save.
- Supabase Auth email/password sign-in, registration and password-reset UI.
- Database foundation for service catalogue, orders, payment events and wallet ledger.
- Read-only admin role foundation and a server-side function that can create an unpaid order draft from an active catalogue item.

### Not yet live
- The new SQL migrations have to be applied to the Supabase project and the Edge Function deployed.
- Verified business SMTP is not configured, so reliable public registration email delivery is not ready.
- The administrator dashboard is a visual preview; secure admin sign-in, staff onboarding and live data views are not finished.
- No authorised TNM/Airtel bundle supplier or fulfilment API is connected.
- No Airtel Money, TNM Mpamba or bank payment API is connected.
- No money movement, deposits, withdrawals, wallet funding, transfers, bill payments, merchant QR, agent network, SMS delivery or live advertising is enabled.
- No production hosting/domain or full security/compliance sign-off has been completed.

Do not enter real financial or sensitive personal information into the preview. Do not activate financial services until provider agreements, applicable Malawi regulatory approvals, secure backend controls, reconciliation and independent security testing are complete.

## Backend setup
See [backend/README.md](backend/README.md) for migration and Edge Function deployment instructions.
