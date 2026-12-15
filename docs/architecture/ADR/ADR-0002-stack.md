# ADR-0002: Next.js Client with shadcn

**Status:** Accepted  
**Date:** 2026-11-28  
**Supersedes:** Earlier full-stack single-app proposal

## Context

The client must be deployed on Vercel and the product owner selected shadcn for UI components.

## Decision

Use:

- Next.js
- TypeScript
- shadcn components
- Tailwind CSS
- shared Zod contracts where practical

The client consumes the separate server API.

## Alternatives

- Separate SPA framework such as Vite + React: rejected because Next.js is preferred.
- Custom component library: rejected; shadcn selected.

## Consequences

**Positive**

- Strong Vercel fit
- Faster UI construction
- Shared TypeScript contracts possible

**Negative**

- Client/server contract maintenance required
- shadcn does not define product states; those come from SRS and screen specs

## Notes

No UI implementation is defined by this ADR.
