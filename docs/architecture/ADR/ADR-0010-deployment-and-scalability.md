# ADR-0010: Deployment and Scalability

**Status:** Accepted  
**Date:** 2026-11-28  
**Supersedes:** Single Vercel deployment proposal

## Context

Client and server are separate deployables. Both are hosted on Vercel. MongoDB Atlas is the managed database.

## Decision

Use two Vercel projects:

- web client
- server API

Use preview deployments per PR and production deployment from `main`. Use Atlas with a transaction-capable cluster. Prefer `/api/*` rewrites to simplify client/server communication.

## Alternatives

- Single Vercel project: rejected by separate-deployment decision.
- Self-hosting or Kubernetes: rejected as excessive for MVP.
- Multi-region: deferred.

## Consequences

**Positive**

- Independent release cycles
- Simple managed hosting
- Clear client/server boundary

**Negative**

- Two deployment pipelines
- More environment variables and integration testing
- Database remains the critical scaling point

## Implementation Notes

- Each Vercel project sets its Root Directory to `web/` or `api/`; the repository root is not a deploy target.
- The API project is a zero-config Express app. Vercel detects `api/src/server.ts` as the entry and serves the exported app, including the `app.listen` form the Vercel Express guide documents.
- `api` builds with `tsc -p tsconfig.build.json` into `dist/`, and `npm start` runs `dist/server.js`. The build config only overrides `noEmit`/`outDir`; `.ts` import specifiers are rewritten to `.js` by `rewriteRelativeImportExtensions`.
- Required API environment variables: `DB_USER`, `DB_PASS`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `BETTER_AUTH_TRUSTED_ORIGINS`. The web project needs `API_URL` pointing at the API deployment.
- Because the web app rewrites `/api/*` to the API, `BETTER_AUTH_URL` is the web origin and auth cookies stay same-origin. Changing that requires CORS with credentials on the API instead.
- Atlas must allow Vercel egress; the MVP allowlist is `0.0.0.0/0`.
