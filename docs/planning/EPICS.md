# Epics — Railway Ticket Booking System

**Version:** Planning draft v0.1  
**Status:** Proposed for approval. This document is a plan, not a new approved product/architecture baseline.  
**Prepared from:** `docs/product/PRODUCT_DISCOVERY.md` v2.0; `docs/requirements/SRS.md` v2.0; `docs/requirements/USE_CASES.md` v1.0; `docs/requirements/ACCEPTANCE_CRITERIA.md` v1.0; `docs/requirements/REQUIREMENT_TRACEABILITY.md` v1.0; `docs/architecture/SYSTEM_ARCHITECTURE.md` v2.0 and `docs/architecture/ADR/ADR-0001`–`ADR-0010`; `docs/database/DATABASE_DESIGN.md`, `COLLECTION_SCHEMAS.md`, `INDEX_STRATEGY.md`, `TRANSACTION_STRATEGY.md`; `docs/api/API_DESIGN.md` and `openapi.yaml`; `docs/domain/DOMAIN_MODEL.md` v2.0 and `BUSINESS_RULES.md` v2.0; `docs/design/USER_FLOWS.md` v2.0 and `SCREEN_SPECIFICATIONS.md` v2.0.

> **Documentation gap:** `TEST_STRATEGY.md` was requested as an input but is **not present** anywhere in the repository. No test strategy content has been inferred. Task `T-028` creates it before test execution starts.

---

## 1. Planning conventions

| Item | Convention |
|---|---|
| Epic IDs | `E-01` … `E-09`; stable grouping IDs only, no external ticket system involved. |
| Task IDs | `T-001` … `T-043`; full definitions in `TASK_BREAKDOWN.md`. |
| Subtask IDs | `T-nnn-Sm`, used only where execution detail is useful. |
| Priority | `P0` = MVP/release gate or critical correctness; `P1` = required for MVP scope; `P2` = quality/optimization after core MVP is working. Priorities are proposed, not approved. |
| Effort | Relative size classes only: `XS=1`, `S=2`, `M=3`, `L=5`, `XL=8` **relative points**. These are uncalibrated planning assumptions, not hours or days. See `TASK_BREAKDOWN.md` section 2 for estimation assumptions. |
| Assumptions | Prefix `PLAN-A-nn` for stated working assumptions; `PLAN-D-nn` for unresolved decisions that must be settled by a named owner. |
| Out of MVP | Holds, cancellation, refund workflow, automatic refund, in-app refund tracking, waitlist, seat class/number/coach, route topology, manual staff booking creation/amendment, capacity editing. No implementation task is created for these. |

---

## 2. Epic portfolio at a glance

| Epic | Functional area | Objective | Tasks | Points (assumption) | Milestone(s) |
|---|---|---|---|---:|---|
| E-01 | Foundations, contracts and database | Establish two deployables, shared API contracts, transaction-capable data store, indexes and config before feature work | T-001–T-004 | 14 | M0, M1 |
| E-02 | Identity and authorization | Better Auth registration/login, server-owned roles, permission matrix, admin user/role management | T-006–T-010 | 18 | M2, M5 |
| E-03 | Catalog and availability | Train management, public search/detail, advisory availability, timezone and BDT display | T-011–T-016 | 21 | M2 |
| E-04 | Booking and capacity correctness | Pending booking, named tickets, atomic payment-success confirmation, immutability, history, outcome UI | T-017–T-023 | 30 | M2, M3, M4 |
| E-05 | Payment integration | SSLCommerz hosted checkout, verified IPN/callback, idempotent provider outcomes | T-024–T-026 | 13 | M3 |
| E-06 | Notifications | Post-commit confirmation email with content derived from the confirmed booking | T-027 | 3 | M3 |
| E-07 | Testing and quality | Test strategy (missing), harness, unit/contract/E2E/concurrency/security/UAT suites | T-028–T-035 | 32 | M1–M5 |
| E-08 | Security, observability and operations | Secrets, structured logs, monitoring, capability-absence verification, refund runbook | T-005, T-036–T-039 | 11 | M1, M4, M5 |
| E-09 | Deployment and release | Vercel pipelines, index rollout, smoke tests, MVP release and rollback | T-040–T-043 | 14 | M1, M5 |

**Total:** 43 tasks, 156 uncalibrated relative points. Points are a planning assumption (see `PROJECT_TIMELINE.md`); they are not a schedule commitment.

---

## 3. Epic definitions

### E-01 — Foundations, contracts and database

**Objective:** Make the approved technical decisions executable before feature implementation: resolve blocking ambiguities, scaffold the two Vercel projects and shared contracts, provision MongoDB Atlas, and define schema/indexes.

**In scope:** decision register; repo layout for Next.js client, TypeScript server and shared Zod/OpenAPI contracts; CI format/lint/typecheck/build; `/api/v1` convention; error envelope; Money and time representation; `user`/`session`/`account`/`verification` adapter collections plus `trains`/`bookings`/`payments`; validators and indexes from `INDEX_STRATEGY.md`.

**Not in scope:** feature endpoints, UI screens, external tickets, Redis, caches, holds, refund collections.

**Requirements addressed:** BR-008; FR-022 (database-level capacity); NFR-003/NFR-004 (representation); CON-006/CON-007; AMB-001/004/007/009/012 technical stances; all `BINV` enforcement prerequisites.

**Use cases enabled:** UC-001–UC-015 (enablement only; no observable product behavior by itself).

**Tasks:** T-001, T-002, T-003, T-004.

**Dependencies / gates:** T-001 must settle `PLAN-D-01` (train vs dated-service) before T-004 index design is frozen. No predecessor epic.

**Deliverables:** decision log, two project skeletons, shared contract package, OpenAPI-aligned schemas, Atlas cluster and index/validator scripts, CI baseline.

**DoD:** CI passes on a clean checkout; local and preview environments can start both apps; index list matches `INDEX_STRATEGY.md`; unresolved decisions are explicitly recorded with owner and due-before milestone.

---

### E-02 — Identity and authorization

**Objective:** Provide authentication and server-owned role enforcement so every capability in `PERM-001`–`PERM-013` behaves identically regardless of access path.

**In scope:** Better Auth with MongoDB adapter, email/password credentials, session validation, `user.additionalFields.role` with `input: false`, registration/login routing, permission guard, 401/403/404 mapping, Admin user creation and role change, operational initial-admin bootstrap runbook.

**Not in scope:** email verification, social providers, client-supplied role authority, public profile role updates, support UI, audit collection.

**Requirements addressed:** ROLE-001–003; PERM-002/003/004/005/006/007/009; FR-001, FR-002, FR-004, FR-024, FR-025; NFR-002; CON-010; AC-UC-001/002/013/014 series.

**Use cases:** UC-001, UC-002, UC-013, UC-014; supporting actor ACT-007.

**Tasks:** T-006, T-007, T-008, T-009, T-010.

**Dependencies:** E-01 contracts, database and config. T-010 gates production release under AMB-009.

**Deliverables:** auth integration, guard middleware/service, admin endpoints, bootstrap runbook, auth tests.

**DoD:** matrix test in AC-UC-014-01 passes for all four actor states and all 13 capabilities; client role claims are ignored; adapter indexes verified; no staff role obtainable through registration.

---

### E-03 — Catalog and availability

**Objective:** Let staff maintain trains and let anyone search trains with advisory remaining seats, Bangladesh times and BDT fares.

**In scope:** `trains` model with immutable `capacity: 100` and authoritative `confirmedCount`; staff create/update API; public search/detail/availability reads; derived `remainingSeats`; provisional sort allowlist; search/detail/staff screens SCR-001–003 and SCR-013–016.

**Not in scope:** dated-service lifecycle until `PLAN-D-01` is resolved; stations collection; stops/segments/coaches/seats; capacity editing; availability cache; final search validation/empty-state product rules (AMB-004 deferred).

**Requirements addressed:** FR-003, FR-005–FR-008, FR-020–FR-022; NFR-003/NFR-004/NFR-008; PERM-001/PERM-007/PERM-008; BINV-001/BINV-006/BINV-017; CON-001/CON-003/CON-006/CON-007; AC-UC-003/004/011/012 series.

**Use cases:** UC-003, UC-004, UC-011, UC-012 (read portion).

**Tasks:** T-011, T-012, T-013, T-014, T-015, T-016.

**Dependencies:** E-01 contracts/data; E-02 guard; frontend screens can start from shared contracts in parallel with backend endpoints (`PLAN-A-02`).

**Deliverables:** train APIs and repositories, availability read endpoint, public and staff screens, search indexes.

**DoD:** all required train fields render with Bangladesh time and BDT; remaining seats are derived and marked advisory; capacity changes are rejected with `403 CAPACITY_CHANGE_FORBIDDEN`; no write path mutates `confirmedCount` except the payment-success transaction.

---

### E-04 — Booking and capacity correctness

**Objective:** Implement the correctness-critical booking lifecycle: pending submission without holds, payment-success confirmation with atomic capacity guard, immutable confirmed bookings, and accurate passenger/staff visibility.

**In scope:** `POST /bookings` with `Idempotency-Key`; quantity and name-count validation; `PENDING_PAYMENT` state; booking indexes; verified-success transaction in `payments` + `trains` + `bookings`; booking reference; `PAID_UNCONFIRMED` outcome; history/detail APIs; booking outcome and history screens SCR-006, SCR-008–SCR-012.

**Not in scope:** holds/reservations; duplicate-submission product deduplication (AMB-008); cancellation; refund workflow; seat identity; staff booking mutation; cross-submission merge.

**Requirements addressed:** FR-004, FR-009–FR-013, FR-015, FR-016, FR-018, FR-019, FR-026–FR-032; NFR-001/NFR-005/NFR-008/NFR-009/NFR-010; PERM-004/PERM-005/PERM-006/PERM-010–PERM-013; BINV-002–BINV-013, BINV-019/BINV-020; CON-001/CON-002/CON-005/CON-011/CON-012; EX-001–EX-005, EX-011; AC-UC-005/007/008/010/015 series.

**Use cases:** UC-005, UC-007, UC-008, UC-010, UC-015; supporting actors ACT-008, ACT-009, ACT-010 (outside application).

**Tasks:** T-017, T-018, T-019, T-020, T-021, T-022, T-023.

**Dependencies:** E-01, E-02 guard, E-03 availability, E-05 checkout initiation and verified notifications. T-019 is the single highest-risk task and sits on the critical path.

**Deliverables:** booking use case and repositories, atomic transaction, outcome constant, history/detail APIs, passenger UI.

**DoD:** `AC-UC-007-05` concurrency test passes; confirmed tickets never exceed 100; duplicate provider success produces one terminal booking and at most one email; `PAID_UNCONFIRMED` shows the exact approved text and no reference, ticket or automatic refund.

---

### E-05 — Payment integration

**Objective:** Route all payment through SSLCommerz hosted checkout and process provider-reported success exactly once.

**In scope:** checkout initiation from a pending booking; opaque server-generated `tran_id`; redirect URL; no direct card collection; form/JSON notification parsing; provider hash verification; IPN and callback sharing one idempotent operation; `NO_OP` acknowledgement for unverified/anomalous/deferred statuses; `clientResultPath`.

**Not in scope:** failure/cancel/pending/unknown user flows (AMB-002), direct card processing, refund API, manual verification as primary flow.

**Requirements addressed:** FR-014, FR-015; NFR-007; PERM provider-only; BINV-025; CON-008; EX-008; AC-UC-006 series and AC-UC-007-01/06.

**Use cases:** UC-006, UC-007; supporting actor ACT-005.

**Tasks:** T-024, T-025, T-026.

**Dependencies:** E-04 booking submission (T-017) and confirmation transaction (T-019); `PLAN-D-04` sandbox credentials and exact verification fields.

**Deliverables:** SSLCommerz adapter, two provider endpoints, provider simulator tests.

**DoD:** sandbox checkout redirects correctly; tampered notifications return `401 PROVIDER_VERIFICATION_FAILED` with no writes; duplicated IPN/callback returns `duplicate: true` and no repeated side effects.

---

### E-06 — Notifications

**Objective:** Send a confirmation email after commit to the registered address, with content matching the confirmed booking.

**In scope:** transactional email adapter (Resend preferred per ADR-0007, subject to `PLAN-D-05`), template for reference/train details/names/total paid, registered-email recipient, post-commit invocation only.

**Not in scope:** SMS/push, outbox, retry/fallback, delivery-status API (AMB-003), receipt/invoice documents.

**Requirements addressed:** FR-017; NFR-006; BINV-021/BINV-022; CON-009; AC-UC-009-01–04.

**Use cases:** UC-009; supporting actor ACT-006.

**Tasks:** T-027.

**Dependencies:** T-019 commit boundary, T-006 registered email, T-005 logging.

**Deliverables:** email adapter, template, tests comparing email content with booking record.

**DoD:** no email for pending or paid-unconfirmed bookings; one email per confirmed booking; content equals committed record; send failure logged without retry flow.

---

### E-07 — Testing and quality

**Objective:** Prove the 65 acceptance criteria and the business invariants, including the concurrency and authorization cases that cannot be verified by inspection.

**In scope:** create the missing `TEST_STRATEGY.md`; test harness with Atlas test database, provider sandbox simulator and email stub; unit, contract, API, E2E, concurrency/idempotency, security and UAT suites; explicit exit criteria.

**Not in scope:** invented acceptance criteria for deferred behaviors; performance/SLO targets while AMB-011 is unresolved; production load testing without approved targets.

**Requirements addressed:** all FR/NFR/PERM/BR and all AC-UC IDs via test tasks (full matrix in `TASK_BREAKDOWN.md` section 5); BINV-001–BINV-026; VERIFICATION checklists in architecture/API/database docs.

**Use cases:** UC-001–UC-015 verification.

**Tasks:** T-028, T-029, T-030, T-031, T-032, T-033, T-034, T-035.

**Dependencies:** T-028 first; harness before suites; E2E and UAT after feature complete.

**Deliverables:** test strategy document, test suites, fixtures, UAT record, defect list.

**DoD:** every one of the 65 acceptance criteria has at least one automated or explicitly recorded manual test; concurrency and permission matrices pass; UAT sign-off recorded in M5.

---

### E-08 — Security, observability and operations

**Objective:** Protect secrets and PII, make critical payment/capacity outcomes observable, verify capability absence, and define the external manual-refund process.

**In scope:** Vercel environment variables and secret inventory; structured log schema with `requestId` and redaction; monitoring signals; negative tests for excluded capabilities; runbook for paid-but-unconfirmed manual refunds outside the app; optional Sentry decision.

**Not in scope:** audit collection, retention/TTL (AMB-011), in-app refund tracking (AMB-013), formal SLOs.

**Requirements addressed:** FR-025–FR-032; NFR-002/NFR-005/NFR-010; PERM-008/PERM-010–PERM-013; CON-011/CON-013/CON-014; EX-005/EX-007/EX-012; AMB-009/013; ADR-0009.

**Use cases:** UC-008, UC-014, UC-015.

**Tasks:** T-005, T-036, T-037, T-038, T-039.

**Dependencies:** E-01 config; T-019/T-020 for refund outcome; release gate for T-038.

**Deliverables:** secret inventory, log schema, dashboard/alert config proposal, capability-absence test results, manual refund runbook.

**DoD:** no secret or card data in logs/git; all excluded capabilities verified absent; runbook names the data staff can use outside the app (`PAID_UNCONFIRMED` status and provider transaction reference) without creating an in-app refund view.

---

### E-09 — Deployment and release

**Objective:** Deploy client and server independently on Vercel with a repeatable preview/production workflow and a controlled MVP release.

**In scope:** two Vercel projects, `/api/*` rewrite or deliberate CORS/cookie configuration, preview per PR, production from `main`, index/validator rollout procedure, smoke test suite, release/rollback plan, MVP release execution.

**Not in scope:** multi-region, Kubernetes, self-hosting, external project-management tickets.

**Requirements addressed:** architecture AD-001/AD-012 and ADR-0001/ADR-0010; deployment workflow section 12.3; smoke scenarios for UC-003–UC-009; AMB-009 bootstrap gate.

**Use cases:** release verification across UC-001–UC-015.

**Tasks:** T-040, T-041, T-042, T-043.

**Dependencies:** E-01 config/contracts; T-035 UAT sign-off; T-038 refund runbook; T-010 initial admin bootstrap.

**Deliverables:** pipelines, deployment runbook, smoke suite, release record, rollback plan.

**DoD:** preview deploys for both projects on PR; production smoke tests pass for search, booking, callback, confirmation/refund notice and staff login; rollback procedure tested in preview.

---

## 4. Cross-cutting concerns by epic

| Concern | Primary epic | Supporting tasks |
|---|---|---|
| Frontend | E-03, E-04 | T-015, T-016, T-022, T-023; shared contracts T-003 |
| Backend | E-02–E-06 | T-006–T-027; layering enforced by T-031 |
| Database | E-01, E-04 | T-004, T-011, T-018, T-019, T-041 |
| Integration | E-05, E-06 | T-024, T-025, T-026, T-027 |
| Testing | E-07 | T-028–T-035 |
| Security | E-02, E-08 | T-006, T-008, T-009, T-034, T-036 |
| Deployment | E-09 | T-002, T-040–T-043 |

---

## 5. Assumptions and unresolved planning decisions

### 5.1 Stated assumptions (`PLAN-A`)

| ID | Assumption | Effect if false |
|---|---|---|
| PLAN-A-01 | The approved v2 baselines are authoritative; deferred items stay out of MVP. | Any newly approved behavior requires new requirements, use cases and ACs before tasks are added. |
| PLAN-A-02 | Frontend can implement approved screens against shared contracts/mocks before backend endpoints are complete. | Frontend tasks move after their API tasks; critical path lengthens. |
| PLAN-A-03 | A transaction-capable Atlas cluster and provider sandbox accounts can be provisioned. | M1/M2 gates cannot be met; escalate at T-001/T-004. |
| PLAN-A-04 | Constraint `capacity: 100` and `confirmedCount` remain on a single train document until DAMB-001 is resolved. | T-011/T-018/T-019 need rework if dated-service identity is introduced. |
| PLAN-A-05 | Email provider preference "Resend" in ADR-0007 is a preference, not a final selection. | T-027 adapter changes; interface stays provider-agnostic. |
| PLAN-A-06 | No sprint cadence is used because sprint length and team capacity are unknown. | If approved, tasks can be grouped into sprints using `PROJECT_TIMELINE.md` formulas. |

### 5.2 Unresolved decisions (`PLAN-D`)

| ID | Decision needed | Owner (proposed) | Blocks / affects | Source |
|---|---|---|---|---|
| PLAN-D-01 | Train template vs dated service; what `departureDate` matches | Product + architecture | T-001, T-004, T-011, T-013, T-015 | AMB-004, DAMB-001 |
| PLAN-D-02 | Booking reference format/generator and collation | Product + backend | T-001, T-019, T-018 | AMB-007 |
| PLAN-D-03 | Controlled initial Admin bootstrap procedure | Product + operations | T-001, T-010, release gate | AMB-009 |
| PLAN-D-04 | SSLCommerz sandbox credentials, exact callback fields and hash verification procedure | Backend + operations | T-024, T-025, T-026 | AMB-002 (status mapping stays deferred) |
| PLAN-D-05 | Final transactional email provider and sender domain | Product + backend | T-027 | ADR-0007 |
| PLAN-D-06 | Test strategy document owner and location | QA/engineering lead | T-028, T-029 | Missing `TEST_STRATEGY.md` |
| PLAN-D-07 | Team composition, availability and calibrated throughput | Engineering lead | All timeline conversion, sprint planning | Unknown capacity |
| PLAN-D-08 | Performance, uptime, accessibility, browser/device, retention and audit targets | Product + operations | Exit criteria beyond M5 | AMB-011 |
| PLAN-D-09 | Minimal registration fields and display formatting rules (names, train fields, money) | Product | T-003, T-007, T-013, T-015 | AMB-006, AMB-012 |
| PLAN-D-10 | Duplicate-submission product behavior | Product | Known risk only; no MVP task beyond technical idempotency | AMB-008, EX-011 |
| PLAN-D-11 | Whether Sentry is adopted | Operations | T-005, T-039 | ADR-0009 optional |
| PLAN-D-12 | Support path for payment/booking issues | Product | Operational docs only | AMB-010 |

**Decision rule:** an unresolved decision may not be silently answered by implementation. Where the approved baseline defines a conservative technical stance (for example, no date field on `trains`, opaque booking reference, `NO_OP` for non-success provider statuses), implementation follows that stance until the decision is formally resolved.

---

## 6. Relationship to other planning documents

- `TASK_BREAKDOWN.md` — task definitions, subtasks, full traceability matrices.
- `MILESTONES.md` — measurable completion conditions and gates.
- `PROJECT_TIMELINE.md` — dependency-based sequence, symbolic timeline scenarios, risks and parallelization.
- `DEPENDENCY_MAP.md` — task-level dependency graph and critical path.
