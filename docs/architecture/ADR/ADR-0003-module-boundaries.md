# ADR-0003: Modular Server Boundaries

**Status:** Accepted  
**Date:** 2026-11-28

## Context

Separate deployment removes the monolith but does not remove the need for domain boundaries.

## Decision

Organize the server into modules:

- `identity`
- `catalog`
- `availability`
- `booking`
- `payment`
- `notification`
- `admin`
- `platform`

API handlers call application services; application services orchestrate modules; modules do not import UI or provider SDKs.

## Alternatives

- Unstructured API routes: rejected due booking correctness risks.
- Layer-only structure: rejected due domain leakage risk.
- Microservices: rejected as premature.

## Consequences

**Positive**

- Clear ownership
- Testable domain logic
- Provider isolation
- Future extraction possible

**Negative**

- Requires disciplined imports and review
- Some orchestration lives in application services
