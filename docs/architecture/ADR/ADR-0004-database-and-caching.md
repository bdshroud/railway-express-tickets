# ADR-0004: MongoDB Atlas

**Status:** Accepted  
**Date:** 2026-11-28  
**Supersedes:** PostgreSQL/Prisma proposal

## Context

The product owner has prior MongoDB experience and selected MongoDB. Booking correctness still requires atomic capacity confirmation.

## Decision

Use **MongoDB Atlas** with a replica set or sharded cluster that supports transactions. Do not use a standalone MongoDB deployment for production booking flows.

Caching is limited to static assets. Do not cache seat availability. Do not introduce Redis in MVP.

## Alternatives

- **PostgreSQL:** stronger defaults for transactional invariants, but not selected.
- **Standalone MongoDB:** rejected; lacks transaction support needed for reliable writes.
- **Redis cache:** rejected; availability could become stale.

## Consequences

**Positive**

- Aligns with team experience
- Works with Better Auth MongoDB adapter
- Flexible document model

**Negative**

- Requires careful atomic update design
- Requires unique indexes and write-conflict handling
- Domain correctness depends more on application discipline

## Required safeguards

- Atomic conditional capacity confirmation
- Idempotency keys for payment callbacks
- Unique indexes for critical identifiers
- No client-side availability writes
