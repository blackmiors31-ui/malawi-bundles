# Malawi Bundles API — foundation

This is an initial backend foundation, not a production-ready authentication service.

## Included
- FastAPI API with PostgreSQL connection configuration.
- User model with unique email/phone fields and customer role by default.
- Argon2 password hashing; passwords are never stored in plaintext.
- Short-lived signed access tokens (5–30 minutes).
- Registration, login, and current-user endpoints.
- Basic per-IP endpoint rate limits and explicit CORS allowlist.

## Run locally
1. Create a PostgreSQL database and a dedicated least-privilege database user.
2. Copy `.env.example` to `.env` and set a strong random `JWT_SECRET` (at least 32 bytes), database URL, and exact allowed origins.
3. Install dependencies: `python -m pip install -r requirements.txt`.
4. Apply a reviewed database migration before starting the API. No automatic schema creation is performed by the app.
5. Start: `uvicorn app.main:app --reload` from this directory.

## Current limitations — do not use with real customers yet
- Database migrations are not yet included; the schema must be migrated before endpoints can run.
- No phone/email verification, password reset, refresh-token rotation, CSRF-protected browser session, administrator MFA, full RBAC, audit trail, or production monitoring yet.
- Access tokens are bearer tokens; do not store them in browser localStorage for a production web app. Prefer secure, HttpOnly, SameSite cookies with CSRF protection when browser sessions are implemented.
- This API does not process money, create wallet balances, accept payments, send SMS, or order/deliver bundles.
- Do not enable financial features until provider contracts, technical certification, security review, and applicable Malawi regulatory approvals are in place.

Never put real secrets in Git or collect real customer/payment data through the static GitHub Pages preview.