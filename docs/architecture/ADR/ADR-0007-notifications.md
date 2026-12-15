# ADR-0007: Transactional Email Notifications

**Status:** Accepted  
**Date:** 2026-11-28

## Context

A confirmed booking must generate a confirmation email. Email failures are deferred.

## Decision

Use a transactional email provider, preferably Resend, from the server application after booking confirmation.

Email content includes:

- booking reference
- train details
- passenger names
- total paid

## Alternatives

- SMTP self-hosting: rejected due operational burden.
- In-app-only confirmation: rejected by SRS.
- SMS/push: out of MVP.

## Consequences

**Positive**

- Simple provider integration
- Clear proof of booking

**Negative**

- Delivery failure/retry behavior deferred
- Formatting rules deferred under AMB-012
