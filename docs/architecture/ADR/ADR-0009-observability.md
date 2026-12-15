# ADR-0009: Logging and Monitoring

**Status:** Accepted  
**Date:** 2026-11-28

## Context

The system needs visibility into payment callbacks, availability decisions, and confirmation outcomes, especially because refunds are manual.

## Decision

Use structured logs and Vercel Logs for both applications. Sentry is optional. Log:

- booking accepted/rejected
- payment callback received
- callback verification result
- availability check result
- confirmation or refund notice outcome
- email request
- access denial

Do not log secrets, passwords, card data, or unnecessary passenger data.

## Alternatives

- No structured logs: rejected.
- Self-hosted observability stack: rejected for MVP.
- Full audit system: deferred under AMB-011.

## Consequences

**Positive**

- Basic operational visibility
- Easier debugging of payment and confirmation cases

**Negative**

- No formal SLOs yet
- No in-app refund tracking view in MVP
