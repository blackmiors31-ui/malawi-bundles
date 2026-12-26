# Extended platform modules

This optional migration adds database structures for family groups, scheduled payments, reward campaigns and spin entries, referrals, merchant payment requests and transactions, agent commissions, issuer token references for virtual cards, reconciliation runs/items, and SMS delivery logs.

Apply only after reviewing the base schema in schema.sql. These tables do not activate money movement or other regulated services. Sensitive writes must be performed by trusted server-side functions after provider verification and required approvals. The virtual-card table stores only an issuer reference/token identifier; never store full card numbers, CVV or PINs.
