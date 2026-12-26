# Backend and account service

Malawi Bundles now uses Supabase Auth for customer email/password authentication and a PostgreSQL `public.profiles` table for non-secret profile data. The browser uses only the Supabase publishable key. Passwords are handled by Supabase Auth and are not stored in `public.profiles`.

The project database has row-level security enabled on `public.profiles`; each authenticated customer can read and update only their own profile. A database trigger creates a profile row when an Auth user is created.

The earlier FastAPI custom-password scaffold has been retired to avoid maintaining two authentication systems. Future privileged operations should be implemented as authenticated Supabase Edge Functions or a separately hosted backend, never with a service-role key in the browser.

Email confirmation remains required. The default Supabase email sender is not suitable for a public launch; configure a verified business SMTP provider and test confirmation and password-reset delivery before accepting real customers. Do not enable wallets, payments, transfers, or bundle delivery until approved provider integrations, regulatory review, audit controls and security testing are complete.
