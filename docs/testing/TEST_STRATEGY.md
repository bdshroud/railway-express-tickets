# Test Strategy — Railway Ticket Booking System

**Version:** Test Strategy v1.0  
**Status:** Active baseline (resolves task `T-028`)  
**Sources:** `docs/requirements/ACCEPTANCE_CRITERIA.md` v1.0, `docs/domain/BUSINESS_RULES.md` v2.0, `docs/api/API_DESIGN.md` v1.0, `docs/database/TRANSACTION_STRATEGY.md` v1.0, `docs/planning/TASK_BREAKDOWN.md`

---

## 1. Objectives and scope

This strategy defines how the MVP is verified across unit invariants, API HTTP contracts, concurrency/idempotency guarantees, security/authorization boundaries, and UI contract checks without inventing behavior for deferred requirements (`AMB-*`, `DAMB-001`, `DCON-001..005`).

---

## 2. Test levels and execution commands

| Level | Location | Runner | Purpose |
|---|---|---|---|
| Unit & domain invariants (`T-030`) | `api/tests/domain-invariants.test.ts` | `cd api && npm test` | Verifies `BINV-001`..`BINV-026`, constants (`FIXED_TRAIN_CAPACITY=100`, `Asia/Dhaka`, `BDT`, exact refund message), log redaction, SSLCommerz `verify_sign` MD5 signature, and confirmation email equality (`NFR-006`). |
| API contract, auth matrix & absence (`T-031`, `T-034`, `T-037`) | `api/tests/api-contract-and-auth.test.ts` | `cd api && npm test` | Exercises real Express routing/middleware over HTTP for `PERM-001`..`PERM-013`, mass-assignment rejection, `401`/`403`/`404`/`409`/`415` error envelopes, `Idempotency-Key` replay/reuse, ownership scoping, and absence of excluded routes (`holds`, `cancel`, `refund`, `waitlist`, `seats`). |
| Payment concurrency & idempotency (`T-019`, `T-025`, `T-026`, `T-033`) | `api/tests/payment-concurrency-idempotency.test.ts` | `cd api && npm test` | Verifies 1-seat/2-concurrent-success race (`AC-UC-007-05`), duplicate IPN/callback idempotency (`AC-UC-007-06`), bounded write-conflict retries, post-commit-only confirmation email, `PAID_UNCONFIRMED` exact message (`AC-UC-008-02`), `401 PROVIDER_VERIFICATION_FAILED`, and `NO_OP` for non-success/unknown transactions. |
| Web contracts & UI absence (`T-015`, `T-022`, `T-023`, `T-037`) | `web/tests/web-contracts.test.ts` | `cd web && npm test` | Verifies API payload normalization, open-redirect safety, BDT/Asia/Dhaka formatting, exact refund notice constant, and static UI source absence of seat/coach/class/cancel/refund/waitlist controls. |
| Static verification | `api/` and `web/` | `npm run typecheck`, `npm run lint`, `npm run build` | Ensures TypeScript strict compliance, ESLint rules, and Next.js / server builds. |

---

## 3. Acceptance Criteria coverage mapping (65 ACs)

| Use Case | AC IDs | Automated test / verification |
|---|---|---|
| UC-001 | `AC-UC-001-01`, `AC-UC-001-02` | `api/src/lib/auth.ts` (`input: false`, `defaultValue: 'PASSENGER'`) + `web/components/auth/sign-up-form.tsx` + `api-contract-and-auth.test.ts` |
| UC-002 | `AC-UC-002-01`..`03` | `api-contract-and-auth.test.ts` (session guard & `401 UNAUTHENTICATED` enforcement) |
| UC-003 | `AC-UC-003-01`..`04` | `api-contract-and-auth.test.ts` (`GET /trains` guest access, `Asia/Dhaka`, `BDT`, `remainingSeats`) + `web-contracts.test.ts` |
| UC-004 | `AC-UC-004-01`..`05` | `api-contract-and-auth.test.ts` (`GET /trains/:id`, `GET /trains/:id/availability` `advisory: true`) + `web-contracts.test.ts` (no seat/coach/class UI) |
| UC-005 | `AC-UC-005-01`..`05` | `api-contract-and-auth.test.ts` (`POST /bookings` range, `COUNT_MISMATCH`, no per-person limit, `PENDING_PAYMENT` state, no hold/reference/email) |
| UC-006 | `AC-UC-006-01`..`04` | `api-contract-and-auth.test.ts` (`POST /payments/init`) + `payment-concurrency-idempotency.test.ts` (non-success `NO_OP`, no card capture) |
| UC-007 | `AC-UC-007-01`..`07` | `payment-concurrency-idempotency.test.ts` (re-check availability, `CONFIRMED`, reference, `confirmedCount <= 100`, 1-seat concurrency race, duplicate callback no-op, immutability) |
| UC-008 | `AC-UC-008-01`..`04` | `payment-concurrency-idempotency.test.ts` + `web-contracts.test.ts` (exact text `Ticket is not available anymore. Your money will be refunded in 48 hours.`, no automatic refund/exception view) |
| UC-009 | `AC-UC-009-01`..`04` | `domain-invariants.test.ts` + `payment-concurrency-idempotency.test.ts` (email recipient equals `user.email`, fields match confirmed booking, never sent for pending/unconfirmed/duplicates) |
| UC-010 | `AC-UC-010-01`..`04` | `api-contract-and-auth.test.ts` (passenger ownership scoping, `404` for other owner) + `web-contracts.test.ts` (no seat/cancel/refund controls) |
| UC-011 | `AC-UC-011-01`..`05` | `api-contract-and-auth.test.ts` (`POST /trains`, `PATCH /trains/:id`, `403 CAPACITY_CHANGE_FORBIDDEN`, `403 FORBIDDEN` for passenger, `Asia/Dhaka` & `BDT`) |
| UC-012 | `AC-UC-012-01`..`03` | `api-contract-and-auth.test.ts` (`GET /bookings` staff unscoped read-only, passenger `403`/`404` isolation, no staff booking mutation routes) |
| UC-013 | `AC-UC-013-01`..`04` | `api-contract-and-auth.test.ts` (`POST /admin/users`, `PATCH /admin/users/:id/role`, role enum rejection, passenger/operator `403`) |
| UC-014 | `AC-UC-014-01`..`04` | `api-contract-and-auth.test.ts` (full `PERM-001`..`PERM-013` matrix, server-owned session role, ownership isolation) |
| UC-015 | `AC-UC-015-01`..`07` | `api-contract-and-auth.test.ts` + `web-contracts.test.ts` (explicit absence of cancel/refund/waitlist/hold/seat/staff-booking-edit endpoints & controls) |

---

## 4. Fixtures, stubs, and deferred exclusions

- **Test isolation:** Automated suites inject deterministic in-memory repositories, session resolvers, SSLCommerz validation stubs, and email capture stubs so tests run reliably offline and without production credentials.
- **Atlas rehearsal:** Live MongoDB Atlas transactions and indexes are verified via `npm run db:indexes` and `docs/operations/DATABASE_ROLLOUT_RUNBOOK.md`.
- **Deferred items:** No test asserts product behavior for `AMB-002` failure/cancel UX, `AMB-003` email retry/outbox, `AMB-004` search sorting/no-result UX, `AMB-007` reference formatting, `AMB-008` cross-submission deduplication, `AMB-011` SLAs/retention, or `DAMB-001` dated services.
