# ADR-0005: Better Auth with MongoDB Adapter

**Status:** Accepted  
**Date:** 2026-11-28  
**Supersedes:** Auth.js proposal

## Context

The product owner selected Better Auth, roles must be enforced server-side only, and the database is MongoDB Atlas.

## Decision

Use **Better Auth** with its official MongoDB adapter. Authentication and role evaluation occur in the server application only.

MVP requirements:

- Email/password credentials
- Server-side session validation
- Passenger/Operator/Admin roles stored and interpreted server-side
- No email verification
- No client-side role authority

## Alternatives

- Auth.js: not selected.
- Hosted auth provider: not selected.
- Custom auth: rejected.

## Consequences

**Positive**

- Official MongoDB adapter exists
- TypeScript-native fit
- Roles remain under application control

**Negative**

- Auth configuration is our responsibility
- Initial Admin provisioning remains deferred under AMB-009
- Registration field validation remains deferred under AMB-006

## Implementation Notes

These are placements, not new decisions; they keep the configuration at the paths Better Auth documents so the CLI and the provider's examples apply directly.

- The single Better Auth instance lives in `api/src/lib/auth.ts`. Better Auth documents `auth.ts` under the project root, `lib/`, or `utils/`, optionally nested under `src/`; its CLI discovers the instance at those paths. `api/src/lib/` is one of them.
- `lib/auth.ts` holds configuration and adapter wiring only. Identity business logic stays in `modules/identity` (MOD-001), so MOD-001 rules and the server-side role enforcement in ADR-0003 are unchanged.
- The MongoDB client is the API's shared client from `src/config/db.ts`, matching the documented `import { client } from "@/db"` pattern; no second client is created for auth.
- The handler is mounted at `/api/auth/{*any}` (Express 5 syntax) before `express.json()`, so Better Auth reads the raw request body.
- The web app only holds `web/lib/auth-client.ts`; it never holds a second auth instance or role logic.
