# Malawi Bundles

Responsive digital-services platform interface for Malawi.

## Current status
- Customer homepage and administrator dashboard preview are published on GitHub Pages.
- Supabase project `malawi-bundles-db` provides the PostgreSQL database and Supabase Auth.
- Customer email/password sign-in, account creation, password-reset UI and sign-out are wired to Supabase Auth using a public publishable key only.
- Customer profiles are stored in `public.profiles` with row-level security: authenticated users can access only their own profile.
- New registrations require email confirmation; a verified business SMTP provider has not yet been configured, so public email delivery is not ready.
- Administrator console remains a static preview. Admin sign-in, roles, customer records and financial reporting are not live.

## Important limitations
No TNM/Airtel supplier API, bundle ordering, payment provider, wallet ledger, money transfer, bill payment, SMS delivery, merchant QR, agent network or live advertising service is connected. Do not enter real financial or sensitive personal information into the preview. No prices, balances, payment confirmations or bundle delivery statuses are fabricated.

Regulated financial services must remain disabled until applicable Malawi regulatory approvals, provider agreements, security review, reconciliation and operational controls are complete.

## Links
- Customer preview: https://blackmiors31-ui.github.io/malawi-bundles/
- Administrator preview: https://blackmiors31-ui.github.io/malawi-bundles/admin.html
- Source repository: https://github.com/blackmiors31-ui/malawi-bundles
