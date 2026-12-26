# Malawi Bundles — Commercial integration runbook

This runbook separates software work that can be completed now from steps that require contracts, credentials, or regulatory approval. The production site must remain in **integration-pending** mode until the relevant external parties approve and test each connection.

## Phase 1 — Checkout and payment collection

### Existing foundation
- Supabase Auth authenticates customers.
- `bundle_orders` stores an order request and its idempotency key.
- `payment_transactions` stores MWK payment records with provider, provider reference, status, idempotency key and verification timestamp.
- The existing `create-service-order` Edge Function creates an unpaid order only. It does not charge a customer or mark an order as paid.

### Required payment flow
1. Customer selects a catalogue item and recipient MSISDN.
2. Server re-reads the active catalogue item and price; never trust a browser-supplied price.
3. Server creates an order and a payment transaction in `initiated` state with a unique idempotency key.
4. Server calls the approved provider's checkout/collection API using server-side secrets.
5. Customer completes the payment in the provider-controlled flow.
6. Provider sends a signed callback to a public webhook endpoint.
7. Webhook verifies signature, merchant/account identity, amount, MWK currency, reference, timestamp and event uniqueness.
8. A database transaction records the verified payment and changes the order to `paid`; only then may fulfilment be queued.
9. A separate reconciliation job compares provider settlement reports with local transactions. Duplicate callbacks must be harmless.

### Provider adapters to implement after partner onboarding
- Airtel Money Malawi merchant collection API.
- TNM Mpamba merchant collection API.
- Bank/payment gateway selected by the business.

Do not assume that an API used in another country is available in Malawi. Use the exact Malawi merchant documentation and sandbox credentials issued to this business. No credentials belong in browser code, Git, or chat.

### Required secrets (names are placeholders, not credentials)
- `AIRTEL_MW_MERCHANT_ID`, `AIRTEL_MW_API_BASE_URL`, `AIRTEL_MW_CLIENT_ID`, `AIRTEL_MW_CLIENT_SECRET`, `AIRTEL_MW_WEBHOOK_SECRET`
- `TNM_MPAMBA_MERCHANT_ID`, `TNM_MPAMBA_API_BASE_URL`, `TNM_MPAMBA_CLIENT_ID`, `TNM_MPAMBA_CLIENT_SECRET`, `TNM_MPAMBA_WEBHOOK_SECRET`
- `PAYMENT_ENVIRONMENT=sandbox` until provider certification and written production approval.

The exact names and authentication scheme must be aligned to each provider's issued specification before deployment.

## Phase 2 — TNM and Airtel bundle fulfilment

### Required flow
1. Import the provider's official product catalogue, SKU, price, validity and availability.
2. Keep products disabled until a supplier relationship and resale permission are confirmed.
3. After verified payment, submit an idempotent fulfilment request to the authorised distributor/operator.
4. Store supplier reference and the raw response in restricted operational logs (redacted of personal data and secrets).
5. Confirm delivery from the supplier's status API or callback.
6. Mark the order `fulfilled` only after authoritative confirmation.
7. On failure or timeout, query supplier status before retrying to avoid duplicate top-ups. Escalate uncertain orders for manual reconciliation/refund.

The live `bundle_catalog` currently has no products. Do not invent SKU codes, package names, prices or validity. Populate it only from the signed supplier catalogue.

### Partner onboarding targets
- TNM Enterprise Services: request written reseller/distributor onboarding, product catalogue, API documentation, sandbox, settlement terms, service-level agreement and production approval.
- Airtel Malawi: request channel-partner/distributor onboarding and API access for Malawi products, including catalogue, sandbox, settlement and fulfilment status APIs.
- A third-party distributor may be considered only after confirming its contractual authority to supply Malawi TNM/Airtel products and its API coverage.

## Phase 3 — Wallet and money movement

### Safe implementation boundary
The database contains wallet account and double-entry journal foundations, but this does **not** mean wallets are enabled or customer funds can be accepted. Keep wallet accounts non-operational until the legal model and regulated partner are confirmed.

### Required controls before activation
- Written advice on whether the planned product requires an RBM payment-service, e-money, remittance or other authorisation.
- Either the required RBM licence/authorisation for the operating entity or a signed agreement with an appropriately authorised provider defining the regulated responsibilities.
- Customer due diligence, AML/CFT, sanctions screening, transaction limits, suspicious-activity escalation and complaints handling.
- Safeguarding/segregation of customer funds where applicable, daily reconciliation, independent audit and insolvency procedures.
- Double-entry postings only from trusted server-side workflows; no client-side balance updates.
- Idempotent deposits, withdrawals and transfers; maker-checker approval for sensitive adjustments; immutable audit events.
- Independent penetration test, disaster recovery/restore test and incident response plan.

Never represent a pending payment as a wallet credit. Never permit a negative balance or a direct client insert into journal tables. Wallet funding, withdrawals, transfers and bill settlement must remain disabled until approval and testing are complete.

## Production release gates

| Gate | Evidence required | Status |
|---|---|---|
| Payment collection | Signed merchant agreement, official Malawi API specification, sandbox pass, production credentials and callback verification | Blocked — partner access required |
| Bundle supply | Written reseller/distributor authority, official catalogue, sandbox fulfilment and settlement terms | Blocked — supplier access required |
| Wallet/money movement | Written regulatory determination and licence/authorised partner evidence, compliance controls and audit sign-off | Blocked — legal/regulatory work required |
| Customer communications | Verified business email sender and tested transactional SMS/email provider | Pending |
| Security | Independent security review, backup restore and operational monitoring | Pending |

## Information required from the business owner
Provide these through the relevant provider's secure onboarding portal, not in this repository:
- Exact registered legal business name and registration number.
- Business registration certificate and tax details, as requested by each provider.
- Authorised director/representative and business contact details.
- Business bank/settlement account details through the provider's secure process.
- Intended role: merchant collecting payments for digital products, authorised reseller/distributor, or regulated wallet/payment-service operator.

Do not send passwords, PINs, OTPs, private keys or API secrets in chat. This repository should contain code and documentation only.
