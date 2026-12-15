# ADR-0001: Separate Client and Server Deployments

**Status:** Accepted  
**Date:** 2026-11-28  
**Supersedes:** Earlier modular monolith proposal

## Context

The product owner prefers separate deployment for client and server rather than a monolith.

## Decision

Deploy the client and server as two separate Vercel projects:

- Next.js client application
- TypeScript server application exposing an HTTPS API

The server remains internally modular even though it is a separate deployable.

## Alternatives

- **Modular monolith:** simpler operations but rejected by product preference.
- **Microservices:** rejected as unnecessary.
- **Function-per-feature:** rejected due fragmented domain logic.

## Consequences

**Positive**

- Independent client/server release cycles
- Clear API boundary
- Better support for future clients

**Negative**

- Requires API contracts and shared validation
- Requires careful CORS/cookie/session configuration
- Two deployments and two sets of environment variables

## Notes

Prefer same-origin-style `/api/*` rewrites on Vercel to reduce cross-origin complexity.
