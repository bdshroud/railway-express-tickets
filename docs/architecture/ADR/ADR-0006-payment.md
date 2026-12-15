# ADR-0006: SSLCommerz Payment Integration

**Status:** Accepted  
**Date:** 2026-11-28

## Context

The SRS requires SSLCommerz payment in BDT. There is no seat hold in MVP.

## Decision

Use SSLCommerz hosted checkout. The server starts checkout and receives callback/IPN notifications. On success, it re-checks availability and either confirms the booking or shows the refund notice.

## Alternatives

- Direct card processing: rejected.
- Manual verification as primary flow: rejected.
- Different payment provider: rejected by SRS.

## Consequences

**Positive**

- No card data handled by our applications
- Callback can trigger authoritative availability check
- Idempotency can prevent duplicate confirmation

**Negative**

- Failure/cancel/pending/unknown statuses are deferred
- Callback reliability must be monitored
- Paid-but-unconfirmed cases require manual refund
