# Malawi Bundles

Responsive Malawi-first bundle platform prototype and development foundation for Airtel and TNM customers.

## Website pages
- `index.html` — public bundle catalogue, network selector, order preview and six-item navigation.
- `dashboard.html` — customer portal for profile, orders/receipts, favourites, recipients, wallet, transfers, bills, rewards, business, agent, family, security and support.
- `admin.html` — original visual admin preview, retained from the existing project.
- `admin-secure.html` — administrator console with Supabase authentication and protected role check.

## Design
- Five solid colours: strong black, dark charcoal, bright strong red, strong green and solid white.
- White symbols centred inside rounded-square icon backgrounds.
- Airtel identity uses red; TNM identity uses green.
- Responsive layout for Android phones, tablets and desktop screens.

## Backend foundation
- `supabase/schema.sql` — core database schema and row-level security.
- `supabase/extended_schema.sql` — additional structures for family, scheduled payments, rewards, referrals, merchants, agents, virtual-card issuer references, reconciliation and SMS logs.
- `js/supabase-config.js` — intentionally blank public Supabase configuration.
- `js/portal.js` — customer authentication/profile and protected admin access wiring.
- `BACKEND_SETUP.md` — setup, integration and launch checklist.

## Important limitations
This is not a live financial service. Bundle catalogue entries and prices in the public prototype are examples and must be verified with authorised suppliers. No real bundle is purchased or delivered. Payments, mobile money, banks, wallet balances, transfers, withdrawals, bill payments, QR payments, refunds, prizes and SMS delivery are not active. They must not be represented as successful until verified server-side with authorised providers.

## Before production
Configure Supabase, review and apply the SQL migrations, configure email/phone verification, assign admin roles securely, test row-level security, connect authorised network/payment/SMS/biller providers, complete applicable Malawi legal and regulatory requirements, and run security and reconciliation tests.

## Current development status
Changes are being prepared on `feature/platform-foundation`. They have not been merged into `main`, deployed or published. Publishing is intentionally postponed until the user is ready and explicitly approves it.
