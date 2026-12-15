# ADR-0008: No Seat Hold, Payment-Time Availability, and Manual Refund

**Status:** Accepted  
**Date:** 2026-11-28  
**Supersedes:** 10-minute hold and hold-expiry job proposal

## Context

The 10-minute hold was considered complex for MVP. The product owner approved removing it.

## Decision

MVP has:

- no seat hold
- advisory availability shown before payment
- authoritative availability check when payment succeeds
- confirmation only if seats remain
- no automatic refund
- manual refund outside the application
- exact refund message: “Ticket is not available anymore. Your money will be refunded in 48 hours.”

## Alternatives

- Keep 10-minute hold: moved to future version.
- Automatic refund: moved to future version.
- Confirm regardless of availability: rejected; causes overselling.

## Consequences

**Positive**

- Simpler MVP flow
- No hold-expiry job
- No automatic refund integration

**Negative**

- Paid-but-unconfirmed cases can occur
- Manual refund obligation has a 48-hour promise
- No in-app refund tracking is defined

## Deferred

- Seat hold
- Automatic refund
- Internal refund exception tracking/admin view
