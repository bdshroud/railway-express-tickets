# AGENTS.md

## Source of truth
- Repo currently has approved docs plus empty `web/`, `api/`, and `.opencode/` scaffolds held by `.gitkeep`; no manifests, lockfiles, CI, tests, framework config, or runnable dev/build/test commands. Do not invent commands or claim checks passed.
- `docs/` is the approved v2 baseline. `docs/architecture/ADR/README.md` is the accepted-decision register and supersedes older v1 proposals. `ADR-0001-modular-monolith.md` has a stale filename: it approves separate client/server deployments.
- Read only the docs relevant to the task: behavior (`requirements/SRS.md`, `USE_CASES.md`, `ACCEPTANCE_CRITERIA.md`, `domain/BUSINESS_RULES.md`); structure (`architecture/SYSTEM_ARCHITECTURE.md`, relevant ADRs); HTTP (`api/API_DESIGN.md`, `api/openapi.yaml`); Mongo/transactions (`database/DATABASE_DESIGN.md`, `COLLECTION_SCHEMAS.md`, `TRANSACTION_STRATEGY.md`, `INDEX_STRATEGY.md`); scope/tests (`product/PRODUCT_DISCOVERY.md`, `planning/MILESTONES.md`, `TASK_BREAKDOWN.md`, `EPICS.md`). Reference details there instead of duplicating or reinterpreting them.
- Do not invent requirements or change approved technologies. Open/deferred inputs (`AMB-*`, `DAMB-001`, `PLAN-D-01..12`, missing `TEST_STRATEGY.md`) need an owner/decision before encoding behavior; see M0 in `docs/planning/MILESTONES.md`.

## Boundaries
- Preserve two Vercel deployables: Next.js `web/` and TypeScript `api/`. `/api/v1` is the API surface; Better Auth owns `/api/auth/*`. Shared Zod contracts are specified but no shared package exists yet.
- Server layering is mandatory: handler → one application service → domain module → repository/adapter. Modules: `identity`, `catalog`, `availability`, `booking`, `payment`, `notification`, `admin`, `platform`. Domain modules import no UI or provider SDKs; MongoDB access stays in repositories.
- Authentication and roles are server-owned: derive `userId` and role from the session, never the request; enforce the approved permission matrix server-side; reject client-supplied `role`, `status`, `capacity`, `confirmedCount`, or `bookingReference`. A passenger cannot read another passenger’s booking.

## Correctness and MVP guardrails
- MongoDB is the source of truth for seat availability: `trains.confirmedCount` is the only counter and remaining seats are derived. Availability reads are advisory, never cached or reserved. Increment `confirmedCount` only inside the payment-success transaction and only while `confirmedCount + quantity <= capacity`; follow `database/TRANSACTION_STRATEGY.md`.
- Protect booking consistency and payment idempotency with the documented idempotency keys/unique indexes, bounded retry, and verified provider-success handling. Only provider-reported success changes state; non-success statuses are logged `NO_OP`; duplicate/unknown transaction IDs are logged `200` no-ops; side effects happen only after commit. Take the exact `PAID_UNCONFIRMED` notice from `BUSINESS_RULES.md` BINV-010/UC-008 — never paraphrase or store it as DB text.
- Do not add holds, capacity edits, cancellation/refunds, refund tracking/admin exception views, waitlist, seat numbers/classes, per-user limits, staff-created/amended bookings, Redis/caches, background jobs, email retry/outbox, TTL/audit collections, or other deferred MVP behavior. See `PRODUCT_DISCOVERY.md` and `SYSTEM_ARCHITECTURE.md` AD-006/AD-010.
- Ask for approval before architectural changes, new dependencies or framework setup, or destructive operations.

## Delivery
- Every implemented feature must map to approved acceptance criteria in `requirements/ACCEPTANCE_CRITERIA.md` and include focused tests; do not invent or test deferred behavior as implemented. `TEST_STRATEGY.md` is missing; task T-028 owns it.
- Keep responses and implementation plans concise.
