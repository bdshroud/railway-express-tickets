# Task Breakdown — Railway Ticket Booking System

**Version:** Planning draft v0.1  
**Status:** Proposed for approval. Task IDs are local planning IDs; no external project-management tickets are created.  
**Sources:** Same approved baseline set listed in `EPICS.md`. `TEST_STRATEGY.md` was not found; task `T-028` creates it.

---

## 1. How to read this document

- Every task has a unique ID, title, scope, linked requirements/use cases/acceptance criteria, dependencies, deliverables, Definition of Done (DoD), priority and effort.
- Subtasks (`T-nnn-Sm`) are execution detail inside a task; they are not separately estimated.
- `P0` = MVP or release gate / critical correctness; `P1` = required MVP scope; `P2` = quality work after the core slice works. Priorities are proposed.
- Requirements referenced: `BR` business, `FR` functional, `NFR` non-functional, `PERM` permission, `CON` constraint, `EX` exceptional scenario, `BINV` business invariant, `AC-UC` acceptance criterion, `UC` use case, `SCR` screen, `ADR` architecture decision.
- Deferred product items (`AMB-002` status mapping, `AMB-003` email retry, `AMB-004` final search rules, `AMB-006` field validation, `AMB-007` reference format, `AMB-008` duplicate-submission product behavior, `AMB-013` refund tracking, `DAMB-001` service identity, `DCON-*`, etc.) are **not** converted into features. Tasks only implement the approved conservative technical stance.

---

## 2. Estimation assumptions

| ID | Assumption |
|---|---|
| EST-A-01 | Effort is expressed only as relative size points: `XS=1`, `S=2`, `M=3`, `L=5`, `XL=8`. No hours, days, cost or deadline is claimed. |
| EST-A-02 | Points assume one engineer working on one task at a time, familiar with TypeScript, Next.js, MongoDB and the approved docs. This is an uncalibrated assumption, not a statement about the actual team. |
| EST-A-03 | A task is "done" only when its DoD is met, including its test evidence; test tasks are explicit rather than hidden inside feature estimates. |
| EST-A-04 | Estimates exclude waiting for external credentials, product decisions, UAT scheduling and provider approvals; those are gates in `PROJECT_TIMELINE.md`. |
| EST-A-05 | Rework caused by resolving `PLAN-D-01` (dated-service identity) or `PLAN-D-02` (reference format) after implementation is not included. Resolve both before M2/M3 respectively. |
| EST-A-06 | Total uncalibrated size: **156 points / 43 tasks**; dependency critical path = **63 points** under unlimited parallelism. Conversion to calendar time requires the team's calibrated throughput (`v`). |

### 2.1 Task index

| ID | Title | Epic | Priority | Effort | Depends on | Milestone |
|---|---|---|---|---:|---|---|
| T-001 | Resolve blocking decisions and record technical stances | E-01 | P0 | M (3) | — | M0 |
| T-002 | Scaffold two deployables and CI baseline | E-01 | P0 | M (3) | T-001 | M1 |
| T-003 | Shared contracts and OpenAPI alignment | E-01 | P0 | M (3) | T-002 | M1 |
| T-004 | Atlas schema, validators and indexes | E-01 | P0 | L (5) | T-001, T-002 | M1 |
| T-005 | Structured logging baseline | E-08 | P1 | S (2) | T-002 | M1 |
| T-006 | Better Auth integration with server-owned roles | E-02 | P0 | L (5) | T-003, T-004 | M2 |
| T-007 | Passenger registration and login | E-02 | P0 | M (3) | T-003, T-006 | M2 |
| T-008 | Server-side permission enforcement layer | E-02 | P0 | L (5) | T-003, T-006 | M2 |
| T-009 | Admin user and role management | E-02 | P1 | M (3) | T-006, T-008 | M2 |
| T-010 | Initial Admin bootstrap runbook | E-02 | P0 | S (2) | T-006 | M2 |
| T-011 | Train persistence model and capacity invariant | E-03 | P0 | M (3) | T-004 | M2 |
| T-012 | Staff train management API | E-03 | P1 | M (3) | T-003, T-008, T-011 | M2 |
| T-013 | Public train search and detail API | E-03 | P0 | L (5) | T-003, T-004, T-008, T-011 | M2 |
| T-014 | Advisory availability read API | E-03 | P0 | S (2) | T-011, T-013 | M2 |
| T-015 | Public search and train detail screens | E-03 | P0 | M (3) | T-003, T-013 | M2 |
| T-016 | Staff screens and role management UI | E-03 | P1 | L (5) | T-009, T-012, T-015 | M2 |
| T-017 | Booking submission use case | E-04 | P0 | L (5) | T-003, T-008, T-014, T-018 | M2 |
| T-018 | Booking persistence and indexes | E-04 | P0 | M (3) | T-004, T-011 | M2 |
| T-019 | Atomic payment-success confirmation transaction | E-04 | P0 | XL (8) | T-005, T-017, T-018 | M3 |
| T-020 | Paid-but-unconfirmed outcome and exact refund notice | E-04 | P0 | M (3) | T-019 | M3 |
| T-021 | Booking history and detail API | E-04 | P1 | M (3) | T-008, T-017, T-018 | M4 |
| T-022 | Passenger booking entry and payment handoff UI | E-04 | P0 | M (3) | T-003, T-015, T-017, T-024 | M3 |
| T-023 | Booking outcome, history and absence-state UI | E-04 | P0 | L (5) | T-015, T-020, T-021 | M4 |
| T-024 | SSLCommerz hosted checkout initiation | E-05 | P0 | L (5) | T-003, T-017 | M3 |
| T-025 | Provider IPN/callback endpoints and hash verification | E-05 | P0 | L (5) | T-005, T-019, T-024 | M3 |
| T-026 | SSLCommerz sandbox replay verification | E-05 | P0 | M (3) | T-025, T-029 | M3 |
| T-027 | Confirmation email adapter and template | E-06 | P1 | M (3) | T-005, T-006, T-019 | M3 |
| T-028 | Create TEST_STRATEGY.md | E-07 | P0 | S (2) | T-001 | M1 |
| T-029 | Test harness, fixtures and provider simulator | E-07 | P0 | M (3) | T-002, T-004, T-028 | M1 |
| T-030 | Unit and domain invariant tests | E-07 | P1 | M (3) | T-011, T-017, T-029 | M4 |
| T-031 | API contract and authorization tests | E-07 | P1 | L (5) | T-003, T-008, T-012, T-013, T-017, T-021, T-025, T-029 | M4 |
| T-032 | End-to-end acceptance suite for all 65 ACs | E-07 | P0 | XL (8) | T-016, T-022, T-023, T-025, T-027, T-029 | M4 |
| T-033 | Concurrency and idempotency test suite | E-07 | P0 | L (5) | T-019, T-025, T-029 | M3 |
| T-034 | Security verification | E-07 | P1 | M (3) | T-005, T-008, T-025, T-029 | M4 |
| T-035 | UAT execution and acceptance sign-off | E-07 | P0 | M (3) | T-032, T-033, T-034 | M5 |
| T-036 | Secrets and environment configuration | E-08 | P0 | M (3) | T-001, T-002 | M1 |
| T-037 | Capability-absence verification | E-08 | P1 | S (2) | T-016, T-021, T-023, T-029 | M4 |
| T-038 | Paid-but-unconfirmed manual refund runbook | E-08 | P0 | S (2) | T-010, T-020 | M4 |
| T-039 | Monitoring signals for critical outcomes | E-08 | P2 | S (2) | T-005, T-025, T-027 | M4 |
| T-040 | Vercel web and API pipelines | E-09 | P0 | L (5) | T-002, T-003, T-036 | M1 |
| T-041 | Database deployment and index rollout procedure | E-09 | P0 | M (3) | T-004, T-036 | M1 |
| T-042 | Release smoke suite and rehearsal | E-09 | P0 | M (3) | T-032, T-038, T-040 | M5 |
| T-043 | MVP production release and rollback | E-09 | P0 | M (3) | T-010, T-035, T-038, T-042 | M5 |

---

## 3. Task definitions

### T-001 — Resolve blocking decisions and record technical stances
- **Epic / priority / effort:** E-01 / P0 / M (3 points, assumption EST-A-01).
- **Description and scope:** Resolve or formally defer `PLAN-D-01`…`PLAN-D-12`. Confirm the conservative stances already in the baselines: no date field on `trains`; opaque booking reference; provider non-success → `NO_OP` logging only; no email retry; no in-app refund tracking; no deduplication of separate submissions. Assign owners to unresolved decisions. Confirm the missing `TEST_STRATEGY.md` owner.
- **Related requirements / UCs / ACs:** BR-001–BR-012 (scoping); AMB-002/003/004/006/007/008/009/011/012/013; DAMB-001/005; DCON-001–005. No AC is newly invented here.
- **Dependencies:** None.
- **Expected deliverables:** Decision log/addendum, updated planning assumptions, explicit list of out-of-scope concepts, named decision owners.
- **Definition of Done:** Every `PLAN-D` item has a resolution or a "deferred until" owner; product owner confirms no deferred item has been turned into MVP behavior; T-004 and T-019 inputs are unblocked.
- **Estimation assumptions:** Decisions can be made with existing approved docs; no new research is assumed beyond a short review of provider documentation.

### T-002 — Scaffold two deployables and CI baseline
- **Epic / priority / effort:** E-01 / P0 / M (3).
- **Description and scope:** Create the Next.js TypeScript client, TypeScript server and shared package layout; configure format, lint, typecheck, build and test commands; create local dev scripts; prepare Vercel project placeholders and `/api/*` rewrite design.
- **Related requirements / UCs / ACs:** Architecture AD-001/AD-002/AD-003/AD-012; ADR-0001/0002/0010. Enables all UCs.
- **Dependencies:** T-001.
- **Expected deliverables:** Repository structure, CI workflow definition, local environment template (no secrets), README for running both apps.
- **Definition of Done:** Clean checkout passes format/lint/typecheck/build; both apps start locally; no secret values committed.
- **Estimation assumptions:** Framework choice is already approved; no framework evaluation assumed.

### T-003 — Shared contracts and OpenAPI alignment
- **Epic / priority / effort:** E-01 / P0 / M (3).
- **Description and scope:** Implement shared Zod schemas for `/api/v1` requests/responses, Money (`amountMinor`, `BDT`), booking statuses, error envelope, pagination, `Idempotency-Key`, advisory availability flag, and server-side refund message constant. Keep schemas aligned with `openapi.yaml`.
- **Related requirements / UCs / ACs:** FR-005–FR-008, FR-014, FR-030; NFR-004/NFR-009; CON-006/CON-012; AC-UC-003-03, AC-UC-003-04, AC-UC-004-02, AC-UC-008-02; API design sections 3, 5, 6.
- **Dependencies:** T-002.
- **Expected deliverables:** Shared contract package, contract tests scaffold, documented mapping to OpenAPI operations.
- **Definition of Done:** Every operation in `openapi.yaml` has a matching Zod contract; unknown fields are rejected by design; refund text exists in exactly one server-side approved constant; contract drift test exists.
- **Estimation assumptions:** Provider field names remain illustrative until `PLAN-D-04`; provider schema is kept permissive but verified server-side.

### T-004 — Atlas schema, validators and indexes
- **Epic / priority / effort:** E-01 / P0 / L (5).
- **Description and scope:** Provision a transaction-capable Atlas cluster per environment; define `trains`, `bookings`, `payments` validators; create application indexes exactly as in `INDEX_STRATEGY.md`; verify Better Auth adapter indexes; no TTL, no holds, no refund/outbox collections.
- **Related requirements / UCs / ACs:** FR-022; NFR-001; BINV-001/BINV-002/BINV-012; CON-001; EX-011. Enables UC-005, UC-007, UC-010.
- **Dependencies:** T-001 (service-date decision), T-002.
- **Expected deliverables:** Environment cluster config, validator documents, index scripts, index verification report, rollback notes.
- **Definition of Done:** Index list matches `INDEX_STRATEGY.md` section 4; `bookingReference` uniqueness is partial and applies only when the field is a string; no TTL index exists; adapter index build verified or equivalents pre-created.
- **Estimation assumptions:** Atlas access and `createIndex` permission available (PLAN-A-03); no data migration because there is no legacy data.
- **Subtasks:**
  - `T-004-S1` Provision replica-set/sharded cluster and database users per environment.
  - `T-004-S2` Create validators for `trains`, `bookings`, `payments` per `COLLECTION_SCHEMAS.md`.
  - `T-004-S3` Create application indexes and verify adapter-managed indexes.
  - `T-004-S4` Record index/validator verification evidence.

### T-005 — Structured logging baseline
- **Epic / priority / effort:** E-08 / P1 / S (2).
- **Description and scope:** Define and implement structured log events and redaction rules from architecture section 11 / ADR-0009: booking accepted/rejected, callback received, verification result, availability result, confirmation, notice shown, email requested, access denied. Add `requestId` propagation.
- **Related requirements / UCs / ACs:** NFR-002; FR-025; ADR-0009; API design section 10. Supports UC-007, UC-008, UC-014.
- **Dependencies:** T-002.
- **Expected deliverables:** Logger module, event schema, redaction tests, Vercel Logs verification; Sentry decision recorded (PLAN-D-11).
- **Definition of Done:** Every required event is emitted with `requestId`; no password, token, secret, card data or full passenger list appears in logs.
- **Estimation assumptions:** Vercel Logs is sufficient; Sentry integration is optional and excluded unless approved.

### T-006 — Better Auth integration with server-owned roles
- **Epic / priority / effort:** E-02 / P0 / L (5).
- **Description and scope:** Configure Better Auth with MongoDB adapter, email/password credentials, server-side session validation, `user.additionalFields.role` with `input: false`, default `PASSENGER`, and server-only role mutation path.
- **Related requirements / UCs / ACs:** FR-001, FR-002, FR-024, FR-025; PERM-002/PERM-003/PERM-009; ROLE-001–003; CON-010; AC-UC-001-01, AC-UC-001-02, AC-UC-002-01, AC-UC-014-02.
- **Dependencies:** T-003, T-004.
- **Expected deliverables:** Auth server instance, adapter config with `MongoClient client`, role field config, session validation helper, index evidence.
- **Definition of Done:** Registration cannot supply a role; sessions are validated server-side; role is read from persisted `user.role`; adapter collections keep default names; no email verification flow.
- **Estimation assumptions:** Better Auth version supports `additionalFields.input: false`; verify during implementation.
- **Subtasks:**
  - `T-006-S1` Initialize Better Auth with MongoDB adapter and credential provider.
  - `T-006-S2` Add server-owned role field and default.
  - `T-006-S3` Add session validation helper for API handlers.
  - `T-006-S4` Verify adapter indexes and transaction configuration.

### T-007 — Passenger registration and login
- **Epic / priority / effort:** E-02 / P0 / M (3).
- **Description and scope:** Expose delegated Better Auth registration/login/logout behavior to the client with role-appropriate routing; preserve selected train across login/registration continuation (FLOW-AUTH-01, SCR-004/005).
- **Related requirements / UCs / ACs:** FR-001, FR-002, FR-004; PERM-002/PERM-003; UC-001, UC-002; AC-UC-001-01, AC-UC-001-02, AC-UC-002-01, AC-UC-002-02; SCR-004, SCR-005.
- **Dependencies:** T-003, T-006.
- **Expected deliverables:** Auth UI integration, registration/login handlers delegated to Better Auth, routing by persisted role, continuation behavior.
- **Definition of Done:** Guest can register a passenger account and log in; failed login grants no session; client-supplied role is ignored; exact validation/error wording stays deferred where baseline defers it.
- **Estimation assumptions:** Minimal registration field set from `PLAN-D-09`; no email verification.

### T-008 — Server-side permission enforcement layer
- **Epic / priority / effort:** E-02 / P0 / L (5).
- **Description and scope:** Implement one reusable server-side guard for `PERM-001`–`PERM-013`, ownership scoping from session `userId`, and 401/403/404 mapping. Apply to every versioned handler before service calls.
- **Related requirements / UCs / ACs:** FR-004, FR-025; NFR-002; PERM-001–PERM-013; CON-010/CON-011; UC-014; AC-UC-002-03, AC-UC-005-01, AC-UC-010-01, AC-UC-011-04, AC-UC-012-02, AC-UC-013-03, AC-UC-014-01–04, AC-UC-015-04.
- **Dependencies:** T-003, T-006.
- **Expected deliverables:** Guard module, permission matrix configuration, ownership helper, error mapping table integration.
- **Definition of Done:** Matrix test covers every actor/capability cell; passenger requesting another booking receives `404` with no data; client role claims never influence decisions; denied attempts produce no restricted data.
- **Estimation assumptions:** Permission matrix is complete and approved in SRS; no dynamic policy engine.
- **Subtasks:**
  - `T-008-S1` Encode PERM-001–013 matrix and capability identifiers.
  - `T-008-S2` Add session/role resolution from persisted user.
  - `T-008-S3` Add ownership scoping helper for passenger booking reads.
  - `T-008-S4` Wire guard into all handlers and map errors.

### T-009 — Admin user and role management
- **Epic / priority / effort:** E-02 / P1 / M (3).
- **Description and scope:** Implement `POST /api/v1/admin/users` and `PATCH /api/v1/admin/users/{userId}/role` via server-only Better Auth path; validate the three-role enum; no bootstrap endpoint.
- **Related requirements / UCs / ACs:** FR-024, FR-025; PERM-009; CON-010; UC-013; AC-UC-013-01–04, AC-UC-014-02.
- **Dependencies:** T-006, T-008.
- **Expected deliverables:** Admin endpoints, role enum validation, admin tests.
- **Definition of Done:** Only authenticated Admin can create users or change roles; only `PASSENGER`/`OPERATOR`/`ADMIN` accepted; role changes affect subsequent authorization immediately.
- **Estimation assumptions:** Admin field set limited to Better Auth core fields (AMB-006).

### T-010 — Initial Admin bootstrap runbook
- **Epic / priority / effort:** E-02 / P0 / S (2).
- **Description and scope:** Define a controlled operational action to create the first Admin before launch. No product use case, endpoint or collection is added.
- **Related requirements / UCs / ACs:** FR-024; PERM-009; AMB-009; UC-013 E3; no AC asserts a bootstrap flow.
- **Dependencies:** T-006.
- **Expected deliverables:** Runbook with prerequisites, approver, steps, verification and revocation/rotation note.
- **Definition of Done:** Ops owner can create exactly one initial Admin without expanding public capabilities; runbook is a release gate condition; no bootstrap API exists.
- **Estimation assumptions:** Operations team can execute a controlled server-side procedure; audit of bootstrap is out of scope under AMB-011.

### T-011 — Train persistence model and capacity invariant
- **Epic / priority / effort:** E-03 / P0 / M (3).
- **Description and scope:** Implement `trains` repository with `capacity: 100` immutable, `confirmedCount` 0..100, Asia/Dhaka timezone constant, BDT Money, schedule and route scalars; validator enforcement.
- **Related requirements / UCs / ACs:** FR-006–FR-008, FR-020–FR-022; NFR-001/NFR-003/NFR-004; BINV-001/BINV-002/BINV-017; CON-001/CON-003/CON-006/CON-007; AC-UC-003-03, AC-UC-003-04, AC-UC-011-01–03, AC-UC-011-05.
- **Dependencies:** T-004.
- **Expected deliverables:** Train repository, validator integration, capacity guard verification.
- **Definition of Done:** Creation always sets `capacity: 100`; no update path writes `capacity` or `confirmedCount`; validator rejects out-of-range counts and non-BDT currency.
- **Estimation assumptions:** No service-date field until `PLAN-D-01` is resolved (PLAN-A-04).

### T-012 — Staff train management API
- **Epic / priority / effort:** E-03 / P1 / M (3).
- **Description and scope:** Implement `POST /api/v1/trains` and `PATCH /api/v1/trains/{trainId}` with strict Zod bodies, capacity/ confirmedCount rejection (`403 CAPACITY_CHANGE_FORBIDDEN`), staff role guard, and booking snapshot preservation.
- **Related requirements / UCs / ACs:** FR-020–FR-022, FR-025; PERM-007/PERM-008; CON-001/CON-003; UC-011; AC-UC-011-01–05, AC-UC-014-04, AC-UC-012-03 (no booking mutation).
- **Dependencies:** T-003, T-008, T-011.
- **Expected deliverables:** Two endpoint handlers, service, error mapping, tests.
- **Definition of Done:** Only Operator/Admin can create/update; capacity change rejected; later fare/schedule edits do not rewrite confirmed bookings; no refund/cancel/seat fields accepted.
- **Estimation assumptions:** Field formatting rules deferred (AMB-012) — minimal structural validation only.

### T-013 — Public train search and detail API
- **Epic / priority / effort:** E-03 / P0 / L (5).
- **Description and scope:** Implement `GET /api/v1/trains`, `GET /api/v1/trains/{trainId}`, pagination, provisional sort allowlist, derived advisory `remainingSeats`, no `confirmedCount` exposure, no cache, no reservation.
- **Related requirements / UCs / ACs:** FR-003, FR-005–FR-008; NFR-003/NFR-004/NFR-008; PERM-001; BR-001; CON-006/CON-007; UC-003, UC-004; AC-UC-003-01–04, AC-UC-004-01/02/04/05; EX-010 (no invented no-result rule).
- **Dependencies:** T-003, T-004, T-008, T-011.
- **Expected deliverables:** Search/detail handlers, repository queries using the compound index, response mapping, tests.
- **Definition of Done:** Guest can search without session; every result includes all required fields; times render in Bangladesh timezone and fares in BDT; remaining seats are advisory and derived; no state mutation occurs.
- **Estimation assumptions:** `departureDate` matching follows the conservative stance until `PLAN-D-01` is resolved; sort allowlist is provisional per AMB-004.

### T-014 — Advisory availability read API
- **Epic / priority / effort:** E-03 / P0 / S (2).
- **Description and scope:** Implement `GET /api/v1/trains/{trainId}/availability` returning `capacity`, derived `remainingSeats`, `advisory: true` and the approved note; strictly read-only.
- **Related requirements / UCs / ACs:** FR-006, FR-009, FR-011; NFR-008; BINV-006; AC-UC-004-01; supports AC-UC-005-01 and AC-UC-007-01.
- **Dependencies:** T-011, T-013.
- **Expected deliverables:** Availability endpoint, unit tests for `capacity - confirmedCount`, cache-absence verification.
- **Definition of Done:** No write to `trains`, no hold, no cache; response is marked advisory; confirmed count is not exposed.
- **Estimation assumptions:** Availability read may be stale by design.

### T-015 — Public search and train detail screens
- **Epic / priority / effort:** E-03 / P0 / M (3).
- **Description and scope:** Implement SCR-001–SCR-003 with search entry, results and details; render BDT fares, Bangladesh times, advisory remaining seats; no seat class/number/coach/seat map fields.
- **Related requirements / UCs / ACs:** FR-003, FR-005–FR-008, FR-027; NFR-003/NFR-004; PERM-001; UC-003, UC-004; AC-UC-003-01–04, AC-UC-004-01–05, AC-UC-015-03; SCR-001–003.
- **Dependencies:** T-003, T-013.
- **Expected deliverables:** Client screens, shared components, client-side formatting, navigation to sign-in for guests.
- **Definition of Done:** All required fields visible; advisory label present; no excluded seat/journey field; guest continuation requires authentication without creating a booking.
- **Estimation assumptions:** shadcn components approved; exact visual design and no-result presentation remain deferred (AMB-004).

### T-016 — Staff screens and role management UI
- **Epic / priority / effort:** E-03 / P1 / L (5).
- **Description and scope:** Implement SCR-013–SCR-017: staff landing, train list, train create/edit with fixed capacity display, booking administration (read-only) and Admin user/role management.
- **Related requirements / UCs / ACs:** FR-020–FR-025, FR-028; PERM-006/PERM-007/PERM-009/PERM-010; UC-011–UC-013; AC-UC-011-01–05, AC-UC-012-01–03, AC-UC-013-01–04; SCR-013–017.
- **Dependencies:** T-009, T-012, T-015.
- **Expected deliverables:** Staff screens, role-based navigation, read-only booking view, admin user/role forms.
- **Definition of Done:** Passenger cannot reach staff areas; Operator cannot reach user/role management; no edit/cancel/refund/create-booking action exists in booking administration; capacity shown as fixed 100.
- **Estimation assumptions:** Empty states and detailed validation messages deferred where baseline defers them.

### T-017 — Booking submission use case
- **Epic / priority / effort:** E-04 / P0 / L (5).
- **Description and scope:** Implement `POST /api/v1/bookings` with required `Idempotency-Key`; validate quantity 1..remaining seats and `passengerNames.length === quantity`; create `PENDING_PAYMENT`; generate opaque `providerTransactionId`; call checkout adapter; do not hold, decrement, assign reference or write payment.
- **Related requirements / UCs / ACs:** FR-004, FR-009, FR-010, FR-015, FR-029; NFR-008; PERM-004; BINV-003/BINV-004/BINV-005/BINV-006/BINV-007; CON-002/CON-005; UC-005; AC-UC-005-01–05, AC-UC-006-01, AC-UC-015-05; EX-001–EX-003.
- **Dependencies:** T-003, T-008, T-014, T-018.
- **Expected deliverables:** Application service, handler, idempotency replay behavior, checkout adapter interface, tests.
- **Definition of Done:** Accepted request returns 201 with pending booking and redirect URL; invalid quantity/name count rejected before checkout; replay with same key/body returns original response with `Idempotency-Replayed: true`; different body returns `409 IDEMPOTENCY_KEY_REUSE`; no capacity or payment write.
- **Estimation assumptions:** Cross-submission deduplication deliberately not implemented (AMB-008).
- **Subtasks:**
  - `T-017-S1` Validate boundary schema and cross-field rules.
  - `T-017-S2` Evaluate advisory availability for pre-payment range check.
  - `T-017-S3` Insert pending booking and generate `tran_id`.
  - `T-017-S4` Implement idempotency-key replay/conflict behavior.
  - `T-017-S5` Invoke checkout initiation adapter and return redirect.

### T-018 — Booking persistence and indexes
- **Epic / priority / effort:** E-04 / P0 / M (3).
- **Description and scope:** Implement `bookings` repository and required indexes: unique `providerTransactionId`, partial unique `bookingReference`, `(userId, createdAt:-1)`, `(trainId, status)`, `(status, createdAt:-1)`, `(createdAt:-1)`; enforce string `userId` vs ObjectId `trainId`.
- **Related requirements / UCs / ACs:** FR-016, FR-018, FR-019; BINV-012/BINV-014/BINV-015; NFR-001/NFR-005; EX-011; supports UC-005, UC-007, UC-010, UC-012.
- **Dependencies:** T-004, T-011.
- **Expected deliverables:** Repository methods, index assertions, snapshot fields for email/history.
- **Definition of Done:** Partial uniqueness allows multiple null references; duplicate `providerTransactionId` rejected; passenger queries are keyed by session-derived `userId`; confirmed documents have no update path.
- **Estimation assumptions:** Reference format remains opaque until `PLAN-D-02`; collation stays binary.

### T-019 — Atomic payment-success confirmation transaction
- **Epic / priority / effort:** E-04 / P0 / XL (8).
- **Description and scope:** Implement the critical transaction: verify provider success first; correlate booking by `providerTransactionId`; insert `payments` idempotency record; conditional increment of `trains.confirmedCount` only if `confirmedCount + quantity <= capacity`; terminal booking update to `CONFIRMED` (with reference) or `PAID_UNCONFIRMED`; bounded write-conflict retry; post-commit side effects only.
- **Related requirements / UCs / ACs:** FR-011, FR-012, FR-013, FR-015, FR-016; NFR-001/NFR-005/NFR-008; BINV-002/BINV-006/BINV-008/BINV-009/BINV-010/BINV-012/BINV-013; CON-001; UC-007; AC-UC-007-01–07, AC-UC-008-01, AC-UC-009-04; EX-011; AC-UC-006-03.
- **Dependencies:** T-005, T-017, T-018.
- **Expected deliverables:** Payment-success application service, transaction wrapper, capacity guard, status transition logic, retry policy, post-commit dispatch hook.
- **Definition of Done:** All three writes commit or roll back together; duplicate transaction id is a no-op; one-seat/two-success case confirms exactly one booking; no email or UI side effect occurs inside a retried transaction; no path increments `confirmedCount` outside this service.
- **Estimation assumptions:** Atlas replica set supports transactions (PLAN-A-03); reference generator decided before this task (PLAN-D-02).
- **Subtasks:**
  - `T-019-S1` Correlate verified provider success to a pending booking and reject terminal states defensively.
  - `T-019-S2` Insert `payments` record with unique `providerTransactionId` as idempotency lock.
  - `T-019-S3` Implement atomic capacity guard and increment on `trains`.
  - `T-019-S4` Implement confirmed and paid-unconfirmed terminal status updates.
  - `T-019-S5` Implement bounded whole-transaction retry on write conflicts.
  - `T-019-S6` Dispatch email/notice only after commit.

### T-020 — Paid-but-unconfirmed outcome and exact refund notice
- **Epic / priority / effort:** E-04 / P0 / M (3).
- **Description and scope:** Implement `PAID_UNCONFIRMED` state, `refundNotice.code` marker, server-side approved message constant and API response; no refund initiation, no refund status, no exception view, no automatic re-confirmation.
- **Related requirements / UCs / ACs:** FR-012, FR-030–FR-032; NFR-009/NFR-010; BINV-010/BINV-011; PERM-011/PERM-013; CON-012/CON-013; UC-008; AC-UC-008-01–04, AC-UC-009-04, AC-UC-015-06/07; EX-004, EX-012.
- **Dependencies:** T-019.
- **Expected deliverables:** Outcome service, refund notice constant/response, no-refund verification, external handoff notes.
- **Definition of Done:** Exact text is `Ticket is not available anymore. Your money will be refunded in 48 hours.`; no reference/ticket/email is produced; no refund API or tracking record exists; message is not stored as database text.
- **Estimation assumptions:** Manual refund process is external (T-038); no in-app exception view (AMB-013).

### T-021 — Booking history and detail API
- **Epic / priority / effort:** E-04 / P1 / M (3).
- **Description and scope:** Implement `GET /api/v1/bookings` and `GET /api/v1/bookings/{bookingId}` with passenger ownership scoping, staff unscoped access, filters/sorting/pagination, required fields and `PAID_UNCONFIRMED` notice.
- **Related requirements / UCs / ACs:** FR-004, FR-018, FR-019, FR-023, FR-025; NFR-002/NFR-003/NFR-004/NFR-005; BINV-013/BINV-014/BINV-015/BINV-023/BINV-024; PERM-005/PERM-006; UC-010, UC-012; AC-UC-002-03, AC-UC-007-07, AC-UC-010-01–04, AC-UC-012-01–03, AC-UC-014-03.
- **Dependencies:** T-008, T-017, T-018.
- **Expected deliverables:** List/detail handlers, repository queries, response mapping, ownership tests.
- **Definition of Done:** Passenger sees only own bookings; other-owner requests return `404`; staff see all bookings read-only; each record shows reference, train details, names, total paid and status; no edit/cancel/refund route exists.
- **Estimation assumptions:** Empty-history presentation deferred; no ticket number field.

### T-022 — Passenger booking entry and payment handoff UI
- **Epic / priority / effort:** E-04 / P0 / M (3).
- **Description and scope:** Implement SCR-006 and SCR-007: quantity selection up to advisory remaining seats, one name field per ticket, review summary in BDT/Bangladesh time, handoff to SSLCommerz without collecting card details.
- **Related requirements / UCs / ACs:** FR-004, FR-009, FR-010, FR-014, FR-029; NFR-007/NFR-008; PERM-004; UC-005, UC-006; AC-UC-004-03, AC-UC-005-01–03, AC-UC-005-05, AC-UC-006-01, AC-UC-015-03/05; SCR-006, SCR-007.
- **Dependencies:** T-003, T-015, T-017, T-024.
- **Expected deliverables:** Booking form, dynamic name fields, payment handoff component, validation states.
- **Definition of Done:** Quantity outside advisory range and name-count mismatch block submission; no seat/coach/class field exists; redirect goes to provider; no card input is rendered by our UI.
- **Estimation assumptions:** Name formatting rules deferred (AMB-012); client validation mirrors shared Zod contracts.

### T-023 — Booking outcome, history and absence-state UI
- **Epic / priority / effort:** E-04 / P0 / L (5).
- **Description and scope:** Implement SCR-008–SCR-012: confirmation view, exact refund notice view, booking history list/detail and cancellation-unavailable state; no seat identity and no refund/cancel/waitlist actions.
- **Related requirements / UCs / ACs:** FR-017–FR-019, FR-026–FR-032; NFR-003/NFR-004/NFR-005/NFR-009/NFR-010; UC-008, UC-009, UC-010, UC-015; AC-UC-007-02–04 (render), AC-UC-008-02, AC-UC-010-01–04, AC-UC-015-01–03; SCR-008–012.
- **Dependencies:** T-015, T-020, T-021.
- **Expected deliverables:** Outcome screens, history/detail screens, read-only ticket view, absence states.
- **Definition of Done:** Refund notice text matches the approved constant exactly; confirmed view shows required fields; no edit/cancel/refund/waitlist/seat controls; unauthorized detail access cannot display another user's data.
- **Estimation assumptions:** Confirmation email rendering is separate (T-027); empty-history content deferred.

### T-024 — SSLCommerz hosted checkout initiation
- **Epic / priority / effort:** E-05 / P0 / L (5).
- **Description and scope:** Implement server adapter that starts hosted checkout using the pending booking's `providerTransactionId`, fare in BDT and configured standard methods; return `redirectUrl`; never collect card data.
- **Related requirements / UCs / ACs:** FR-014; NFR-007; BINV-025; CON-008; UC-006; AC-UC-006-01/02; supports AC-UC-005-05.
- **Dependencies:** T-003, T-017.
- **Expected deliverables:** SSLCommerz adapter, sandbox config, checkout failure mapping (`502 UPSTREAM_UNAVAILABLE`), method configuration check.
- **Definition of Done:** Sandbox checkout initiates with server-generated `tran_id`; available methods match the configured account set; no card fields are handled by our applications.
- **Estimation assumptions:** Sandbox credentials and exact request fields resolved under `PLAN-D-04`.

### T-025 — Provider IPN/callback endpoints and hash verification
- **Epic / priority / effort:** E-05 / P0 / L (5).
- **Description and scope:** Implement `POST /api/v1/payments/sslcommerz/ipn` and `/callback`; parse form-urlencoded/JSON; verify provider hash before any write; call the T-019 success operation; acknowledge verified anomalies with `200`; return `clientResultPath` for browser callback; no user session accepted.
- **Related requirements / UCs / ACs:** FR-014, FR-015; NFR-007; CON-008; EX-008; UC-006, UC-007; AC-UC-006-03/04, AC-UC-007-01/06; API design sections 4.4, 6.5, 8.2.
- **Dependencies:** T-005, T-019, T-024.
- **Expected deliverables:** Two provider endpoints, verification helper, anomaly logging, response mapping.
- **Definition of Done:** Tampered request returns `401 PROVIDER_VERIFICATION_FAILED` with no writes; unknown `tran_id` returns verified `200` no-op and logs anomaly; duplicate notification returns `duplicate: true` with no second side effect; non-success statuses are `NO_OP` with no invented user flow.
- **Estimation assumptions:** Provider-defined hash fields confirmed by `PLAN-D-04`; status-to-outcome mapping remains deferred (AMB-002).
- **Subtasks:**
  - `T-025-S1` Parse provider request bodies and validate required correlation fields.
  - `T-025-S2` Verify provider hash before any database access.
  - `T-025-S3` Delegate verified success to T-019 and map outcomes.
  - `T-025-S4` Implement `NO_OP`/anomaly responses and `clientResultPath`.

### T-026 — SSLCommerz sandbox replay verification
- **Epic / priority / effort:** E-05 / P0 / M (3).
- **Description and scope:** Exercise the integrated sandbox flow and replay cases: callback first, IPN first, duplicate IPN, duplicate callback, both, and unknown transaction.
- **Related requirements / UCs / ACs:** FR-014, FR-015; EX-011; UC-006, UC-007; AC-UC-006-01–04, AC-UC-007-06.
- **Dependencies:** T-025, T-029.
- **Expected deliverables:** Replay test report, provider configuration evidence, anomaly log samples.
- **Definition of Done:** Either notification can be first; one terminal outcome; duplicates produce no extra booking, capacity increment or email; evidence stored for M3 gate.
- **Estimation assumptions:** Sandbox is reachable and stable (PLAN-A-03/PLAN-D-04).

### T-027 — Confirmation email adapter and template
- **Epic / priority / effort:** E-06 / P1 / M (3).
- **Description and scope:** Implement transactional email send after commit using a provider adapter (Resend preferred, `PLAN-D-05`), template with booking reference, train details, passenger names and total paid, recipient from registered user email.
- **Related requirements / UCs / ACs:** FR-017; NFR-006; BINV-021/BINV-022/BINV-023/BINV-024; CON-009; UC-009; AC-UC-009-01–04; ADR-0007.
- **Dependencies:** T-005, T-006, T-019.
- **Expected deliverables:** Email adapter, template, post-commit invocation, content-equality tests.
- **Definition of Done:** Email sent only for `CONFIRMED`; recipient equals registered email; content matches booking record; failure logged only; no outbox/retry/status API.
- **Estimation assumptions:** Provider selection resolved before implementation; delivery failure behavior deferred (AMB-003).

### T-028 — Create TEST_STRATEGY.md
- **Epic / priority / effort:** E-07 / P0 / S (2).
- **Description and scope:** Author the missing test strategy: test levels, AC-to-test mapping policy, fixtures, provider/email stubs, environments, entry/exit criteria, defect handling, and explicit exclusion of deferred behaviors.
- **Related requirements / UCs / ACs:** All FR/NFR/PERM/BR and AC-UC-001-01–AC-UC-015-07 (coverage policy); no product behavior invented.
- **Dependencies:** T-001.
- **Expected deliverables:** `TEST_STRATEGY.md` in the docs tree at a location approved by the QA owner.
- **Definition of Done:** Document reviewed by engineering/product; all 65 ACs have a planned test level; concurrency and permission matrix are mandatory gates; deferred items have no test criteria.
- **Estimation assumptions:** QA owner assigned by `PLAN-D-06`.

### T-029 — Test harness, fixtures and provider simulator
- **Epic / priority / effort:** E-07 / P0 / M (3).
- **Description and scope:** Set up unit/integration/E2E runners, Atlas test database, seed trains/users, stub email provider and simulate SSLCommerz notifications with controllable ordering/duplication.
- **Related requirements / UCs / ACs:** Supports every test task T-030–T-035; no direct AC mapping.
- **Dependencies:** T-002, T-004, T-028.
- **Expected deliverables:** Test projects, fixtures, simulator, CI integration, data reset procedure.
- **Definition of Done:** Tests can run from clean checkout and in CI; no production credentials used; simulator can produce success, non-success, duplicate and concurrent notifications.
- **Estimation assumptions:** Test Atlas cluster can be isolated from preview/production.

### T-030 — Unit and domain invariant tests
- **Epic / priority / effort:** E-07 / P1 / M (3).
- **Description and scope:** Test BINV-001–BINV-026 logic: capacity fixed, quantity range, name count, no per-person limit, advisory availability, money/timezone rules, status transitions, reference presence, immutability and exclusion guards.
- **Related requirements / UCs / ACs:** FR-001–FR-032 (logic level); NFR-001–NFR-010; BINV-001–BINV-026; AC-UC-003-03/04, AC-UC-004-02, AC-UC-005-02/03/04, AC-UC-009-03, AC-UC-011-05.
- **Dependencies:** T-011, T-017, T-029.
- **Expected deliverables:** Unit test suite and coverage report.
- **Definition of Done:** All executable invariants have passing tests; no test asserts behavior for deferred items; coverage report attached to M4 gate.
- **Estimation assumptions:** Domain logic is testable without provider/network dependencies.

### T-031 — API contract and authorization tests
- **Epic / priority / effort:** E-07 / P1 / L (5).
- **Description and scope:** Verify OpenAPI/Zod drift, strict bodies, error codes/envelopes, pagination/sort allowlists, idempotency reuse, and full PERM matrix via HTTP-level tests.
- **Related requirements / UCs / ACs:** FR-004, FR-014, FR-015, FR-025; NFR-002; PERM-001–PERM-013; API design sections 5, 8, 12; AC-UC-001-02, AC-UC-002-03, AC-UC-013-03, AC-UC-014-01–04, AC-UC-015-04.
- **Dependencies:** T-003, T-008, T-012, T-013, T-017, T-021, T-025, T-029.
- **Expected deliverables:** Contract test suite, authorization matrix results, error-code checklist.
- **Definition of Done:** Every OpenAPI operation matches implementation; every capability cell grants/denies per matrix; 401/403/404/409 codes match approved contract.
- **Estimation assumptions:** All endpoints implemented before suite completion.

### T-032 — End-to-end acceptance suite for all 65 ACs
- **Epic / priority / effort:** E-07 / P0 / XL (8).
- **Description and scope:** Implement executable coverage for every Given/When/Then criterion in `ACCEPTANCE_CRITERIA.md`, including absence assertions and exact refund text. Where a criterion cannot be automated safely, record a documented manual step in TEST_STRATEGY.
- **Related requirements / UCs / ACs:** AC-UC-001-01 through AC-UC-015-07 (all 65); FR-001–FR-032; NFR-001–NFR-010; UC-001–UC-015.
- **Dependencies:** T-016, T-022, T-023, T-025, T-027, T-029.
- **Expected deliverables:** E2E suite, AC coverage report, manual-step register.
- **Definition of Done:** Coverage report maps all 65 AC IDs to a passing automated test or signed manual step; exact refund text asserted at AC-UC-008-02; concurrency AC-UC-007-05 covered by T-033 evidence.
- **Estimation assumptions:** Stable preview environment and provider sandbox available.
- **Subtasks:**
  - `T-032-S1` Passenger journey: registration/login → search → detail → booking → checkout → confirmation/refund.
  - `T-032-S2` Passenger history/detail and ownership-denial journey.
  - `T-032-S3` Staff journey: trains, bookings, users/roles, capacity rejection.
  - `T-032-S4` Exclusion/absence assertions for UC-015.
  - `T-032-S5` AC coverage report generation.

### T-033 — Concurrency and idempotency test suite
- **Epic / priority / effort:** E-07 / P0 / L (5).
- **Description and scope:** Verify no oversell under concurrent successes, duplicate callbacks sequentially and concurrently, forced write conflicts, retry exhaustion, and no duplicate email/refund notice.
- **Related requirements / UCs / ACs:** FR-011–FR-013, FR-015; NFR-001; BINV-002/BINV-008/BINV-009/BINV-013; EX-011; AC-UC-007-04–07, AC-UC-008-01, AC-UC-009-04; TRANSACTION_STRATEGY verification checklist.
- **Dependencies:** T-019, T-025, T-029.
- **Expected deliverables:** Concurrency test suite, write-conflict injection procedure, evidence for M3/M5 gates.
- **Definition of Done:** One-seat/two-success confirms exactly one; final `confirmedCount <= 100` under N concurrent successes; duplicate delivery produces one payment record and at most one email; no partial state after abort.
- **Estimation assumptions:** Test harness can inject write conflicts or force contention reliably.

### T-034 — Security verification
- **Epic / priority / effort:** E-07 / P1 / M (3).
- **Description and scope:** Direct API attempts for every restricted capability, client role/ownership tampering, mass-assignment attempts (`role`, `status`, `capacity`, `confirmedCount`, `bookingReference`), secret/PII log review and dependency audit.
- **Related requirements / UCs / ACs:** FR-025; NFR-002/NFR-005/NFR-007; PERM-001–PERM-013; CON-014 (implicit in no card data); AC-UC-010-03, AC-UC-011-03/04, AC-UC-012-02, AC-UC-013-03, AC-UC-014-01–04; ADR-0009.
- **Dependencies:** T-005, T-008, T-025, T-029.
- **Expected deliverables:** Security test report, findings list, remediation evidence.
- **Definition of Done:** Every unauthorized attempt denied with no restricted data; no client-supplied authority accepted; no secret/card/PII leakage; high-severity findings resolved or explicitly accepted by product owner.
- **Estimation assumptions:** Dependency audit tooling available in CI.

### T-035 — UAT execution and acceptance sign-off
- **Epic / priority / effort:** E-07 / P0 / M (3).
- **Description and scope:** Product owner executes or witnesses the approved acceptance scenarios, reviews defect list, confirms no deferred behavior was invented, and signs MVP acceptance.
- **Related requirements / UCs / ACs:** All 65 ACs; BR-001–BR-012; UC-001–UC-015.
- **Dependencies:** T-032, T-033, T-034.
- **Expected deliverables:** UAT record, defect disposition, acceptance signature.
- **Definition of Done:** All P0/P1 defects resolved or formally accepted; exact refund text approved; role boundaries and capacity invariant witnessed; sign-off stored for release gate.
- **Estimation assumptions:** Product owner availability is a gate, not an effort estimate.

### T-036 — Secrets and environment configuration
- **Epic / priority / effort:** E-08 / P0 / M (3).
- **Description and scope:** Configure Vercel environment variables for both projects: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `SSLCOMMERZ_*`, `EMAIL_API_KEY`, callback verification secret; define ownership, rotation and non-commit rules.
- **Related requirements / UCs / ACs:** Architecture section 12.4; NFR-002; ADR-0005/0006/0007/0010. Enables all integrations.
- **Dependencies:** T-001, T-002.
- **Expected deliverables:** Secret inventory (names/owners, no values), env templates, rotation note, CI secret checks.
- **Definition of Done:** No secret in Git or logs; each environment has distinct values; production secrets restricted to production project.
- **Estimation assumptions:** Platform access available; rotation procedure documented but not executed in MVP unless required.

### T-037 — Capability-absence verification
- **Epic / priority / effort:** E-08 / P1 / S (2).
- **Description and scope:** Verify that no route, field, UI control, status value or collection exists for cancellations, refund workflow, automatic refund, holds, waitlist, seat class/number/coach, segments, capacity change or staff booking mutation.
- **Related requirements / UCs / ACs:** FR-026–FR-029, FR-031, FR-032; NFR-005/NFR-010; PERM-008/PERM-010–PERM-013; CON-002/CON-004/CON-011; DCON-001–005; UC-015; AC-UC-004-04/05, AC-UC-010-04, AC-UC-012-03, AC-UC-015-01–07; AC-UC-014-04.
- **Dependencies:** T-016, T-021, T-023, T-029.
- **Expected deliverables:** Negative test results, endpoint/field inventory diff against `openapi.yaml`, UI field checklist.
- **Definition of Done:** No permitted path exposes an excluded capability; attempts leave state unchanged; no refund/hold/seat/cancellation collection, index or field added.
- **Estimation assumptions:** Baseline exclusion list complete; any future inclusion requires a new approved baseline.

### T-038 — Paid-but-unconfirmed manual refund runbook
- **Epic / priority / effort:** E-08 / P0 / S (2).
- **Description and scope:** Define the outside-application process for refunding paid-but-unconfirmed payments within the 48-hour promise. Use booking status `PAID_UNCONFIRMED` and provider transaction reference for identification. Explicitly state there is no in-app refund workflow, tracking record or exception view.
- **Related requirements / UCs / ACs:** FR-030–FR-032; NFR-010; CON-013; AMB-013/EX-012; UC-008; AC-UC-008-03/04, AC-UC-015-07.
- **Dependencies:** T-010, T-020.
- **Expected deliverables:** Operations runbook, owner, escalation path, evidence retention guidance within current no-retention rules.
- **Definition of Done:** Ops owner can identify a case without an in-app refund view; runbook states refund is manual and outside the application; no code or collection implements refund state.
- **Estimation assumptions:** Manual refund capability exists outside the product; no support UI (AMB-010).

### T-039 — Monitoring signals for critical outcomes
- **Epic / priority / effort:** E-08 / P2 / S (2).
- **Description and scope:** Configure reviewable signals for callback verification failures, duplicate callbacks, write conflicts, confirmation failures, email send failures and repeated sign-in failures. Formal SLOs remain deferred.
- **Related requirements / UCs / ACs:** Architecture section 11.2; ADR-0009; supports UC-006, UC-007, UC-009, UC-014.
- **Dependencies:** T-005, T-025, T-027.
- **Expected deliverables:** Dashboard/alert configuration proposal, log query examples, on-call notes.
- **Definition of Done:** Each signal is visible in Vercel Logs or approved optional tooling; no SLA/SLO values invented; no sensitive data in queries or views.
- **Estimation assumptions:** Basic platform logging is sufficient; Sentry only if `PLAN-D-11` approves.

### T-040 — Vercel web and API pipelines
- **Epic / priority / effort:** E-09 / P0 / L (5).
- **Description and scope:** Create two Vercel projects, preview deployments per PR, production from `main`, `/api/*` rewrite or deliberate CORS/cookie/CSRF configuration, and CI gates for format/lint/typecheck/tests/build/contracts.
- **Related requirements / UCs / ACs:** AD-001/AD-012; ADR-0001/0010; architecture section 12.3; enables all UCs in deployed environments.
- **Dependencies:** T-002, T-003, T-036.
- **Expected deliverables:** Pipeline configuration, rewrite/CORS decision record, deployment guide.
- **Definition of Done:** PR produces both previews; merge to `main` deploys both projects; session cookie works across client/server boundary; CI blocks merge on failed contract tests.
- **Estimation assumptions:** Same-origin rewrites preferred; if separate domains are chosen, CORS/CSRF work is included in this estimate.

### T-041 — Database deployment and index rollout procedure
- **Epic / priority / effort:** E-09 / P0 / M (3).
- **Description and scope:** Define repeatable rollout for validators and indexes across environments, including verification of unique builds, handling of duplicate values and adapter index readiness before traffic.
- **Related requirements / UCs / ACs:** INDEX_STRATEGY sections 4–5; DATABASE_DESIGN section 8; BINV-001/BINV-002/BINV-012; EX-011.
- **Dependencies:** T-004, T-036.
- **Expected deliverables:** Rollout runbook, verification commands, rollback notes.
- **Definition of Done:** Preview rehearsal shows index builds complete before writes; unique violations are logged as anomalies, not silent failures; no TTL index introduced.
- **Estimation assumptions:** No legacy duplicates; if a populated environment is introduced, data cleanup is extra work.

### T-042 — Release smoke suite and rehearsal
- **Epic / priority / effort:** E-09 / P0 / M (3).
- **Description and scope:** Automate or script the architecture smoke flow: search, booking, provider callback, confirmation and refund-notice outcomes, staff login; rehearse on preview with production-like config.
- **Related requirements / UCs / ACs:** Architecture section 12.3 step 7; UC-003–UC-009; AC-UC-003-01, AC-UC-006-01, AC-UC-007-02, AC-UC-008-02, AC-UC-002-01.
- **Dependencies:** T-032, T-038, T-040.
- **Expected deliverables:** Smoke suite, rehearsal report, go/no-go checklist.
- **Definition of Done:** All smoke scenarios pass on preview; rollback rehearsed; paid-but-unconfirmed path verified with exact message and no email.
- **Estimation assumptions:** Provider sandbox usable for rehearsal.

### T-043 — MVP production release and rollback
- **Epic / priority / effort:** E-09 / P0 / M (3).
- **Description and scope:** Execute production deployment of client and server after all gates; monitor smoke and critical logs; execute rollback plan if a gate fails.
- **Related requirements / UCs / ACs:** BR-001–BR-012; all 65 ACs via T-035/T-042; ADR-0010; architecture section 12.
- **Dependencies:** T-010, T-035, T-038, T-042.
- **Expected deliverables:** Release record, verification evidence, rollback decision log.
- **Definition of Done:** UAT sign-off present; initial Admin exists; refund runbook published; production smoke passes; rollback path verified and available for the release window.
- **Estimation assumptions:** No approved launch date; release occurs only after gates pass (no invented deadline).

---

## 4. Requirement-to-task traceability

### 4.1 Business requirements (BR)

| ID | Tasks |
|---|---|
| BR-001 | T-013, T-015, T-017, T-024, T-019 |
| BR-002 | T-017, T-022 |
| BR-003 | T-011, T-019, T-033 |
| BR-004 | T-017, T-022 |
| BR-005 | T-013, T-015, T-024, T-027 |
| BR-006 | T-019, T-033 |
| BR-007 | T-027 |
| BR-008 | T-006, T-008, T-016 |
| BR-009 | T-012, T-016 |
| BR-010 | T-021, T-016 |
| BR-011 | T-037, T-016, T-021, T-023 |
| BR-012 | T-020, T-023 |

### 4.2 Functional requirements (FR)

| ID | Tasks |
|---|---|
| FR-001 | T-006, T-007 |
| FR-002 | T-006, T-007 |
| FR-003 | T-013, T-015 |
| FR-004 | T-008, T-017, T-021, T-022 |
| FR-005 | T-013, T-015 |
| FR-006 | T-011, T-013, T-014, T-015 |
| FR-007 | T-011, T-013, T-015, T-021, T-023, T-027 |
| FR-008 | T-011, T-013, T-015, T-021, T-023, T-027 |
| FR-009 | T-017, T-022 |
| FR-010 | T-017, T-022 |
| FR-011 | T-014, T-019, T-033 |
| FR-012 | T-019, T-020, T-023 |
| FR-013 | T-011, T-019, T-033 |
| FR-014 | T-024, T-025 |
| FR-015 | T-017, T-019, T-020, T-025 |
| FR-016 | T-018, T-019 |
| FR-017 | T-027 |
| FR-018 | T-008, T-021, T-023 |
| FR-019 | T-021, T-023 |
| FR-020 | T-011, T-012, T-016 |
| FR-021 | T-012, T-016 |
| FR-022 | T-004, T-011, T-012, T-016 |
| FR-023 | T-008, T-021, T-016 |
| FR-024 | T-009, T-016 |
| FR-025 | T-008, T-031, T-034 |
| FR-026 | T-021, T-023, T-037 |
| FR-027 | T-013, T-015, T-022, T-023, T-037 |
| FR-028 | T-008, T-016, T-021, T-037 |
| FR-029 | T-017, T-037 |
| FR-030 | T-020, T-023 |
| FR-031 | T-020, T-037 |
| FR-032 | T-020, T-038, T-037 |

### 4.3 Non-functional requirements (NFR)

| ID | Tasks |
|---|---|
| NFR-001 | T-011, T-019, T-033 |
| NFR-002 | T-008, T-034 |
| NFR-003 | T-011, T-013, T-015, T-021, T-023, T-027 |
| NFR-004 | T-003, T-011, T-013, T-015, T-021, T-023, T-027 |
| NFR-005 | T-019, T-021, T-037 |
| NFR-006 | T-019, T-027 |
| NFR-007 | T-022, T-024 |
| NFR-008 | T-014, T-017, T-019 |
| NFR-009 | T-003, T-020, T-023 |
| NFR-010 | T-020, T-037 |

### 4.4 Permissions (PERM)

| ID | Tasks |
|---|---|
| PERM-001 | T-008, T-013, T-015 |
| PERM-002 | T-007 |
| PERM-003 | T-007 |
| PERM-004 | T-008, T-017, T-022 |
| PERM-005 | T-008, T-021, T-023 |
| PERM-006 | T-008, T-021, T-016 |
| PERM-007 | T-008, T-012, T-016 |
| PERM-008 | T-011, T-012, T-016, T-034 |
| PERM-009 | T-008, T-009, T-016 |
| PERM-010 | T-008, T-016, T-021, T-037 |
| PERM-011 | T-020, T-023, T-037 |
| PERM-012 | T-037 |
| PERM-013 | T-020, T-037 |

### 4.5 Constraints (CON) and exceptional scenarios (EX)

| ID | Treatment / tasks |
|---|---|
| CON-001 | T-004, T-011, T-012, T-016, T-019 |
| CON-002 | T-017, T-037 |
| CON-003 | T-011, T-012 |
| CON-004 | T-015, T-022, T-023, T-037 |
| CON-005 | T-017 |
| CON-006 | T-003, T-011, T-024, T-027 |
| CON-007 | T-011, T-013, T-015, T-021, T-023, T-027 |
| CON-008 | T-024, T-025 |
| CON-009 | T-027 |
| CON-010 | T-006, T-008, T-009 |
| CON-011 | T-016, T-021, T-023, T-037 |
| CON-012 | T-003, T-020, T-023 |
| CON-013 | T-020, T-038 |
| CON-014 | T-022, T-024, T-034 (no card data in our applications/logs) |
| EX-001 | T-017, T-022 |
| EX-002 | T-014, T-017, T-022 |
| EX-003 | T-017, T-022 |
| EX-004 | T-019, T-020, T-023 |
| EX-005 | T-008, T-034 |
| EX-006 | T-011, T-012, T-016 |
| EX-007 | T-016, T-021, T-037 |
| EX-008 | Deferred product behavior; technical `NO_OP`/logging only in T-025. No user-flow task. |
| EX-009 | Deferred retry/fallback; failure logged in T-027. No retry-flow task. |
| EX-010 | Deferred no-result presentation; minimal rendering in T-013/T-015 only, no invented rule. |
| EX-011 | Technical idempotency in T-019, T-025, T-033; product deduplication deferred. |
| EX-012 | Deferred in-app tracking; external runbook T-038 only. |

---

## 5. Acceptance criterion coverage (all 65)

Each AC is mapped to implementation tasks and its verification task. `T-032` is the E2E suite; `T-033` covers concurrency-specific cases.

| AC ID | Implementation / verification tasks |
|---|---|
| AC-UC-001-01 | T-006, T-007 / T-032 |
| AC-UC-001-02 | T-006, T-007, T-008 / T-031, T-032 |
| AC-UC-002-01 | T-006, T-007, T-016, T-022 / T-032 |
| AC-UC-002-02 | T-006, T-007 / T-032 |
| AC-UC-002-03 | T-008, T-021, T-022 / T-031, T-032 |
| AC-UC-003-01 | T-013, T-015 / T-032 |
| AC-UC-003-02 | T-013, T-015 / T-032 |
| AC-UC-003-03 | T-011, T-013, T-015 / T-030, T-032 |
| AC-UC-003-04 | T-011, T-013, T-015 / T-030, T-032 |
| AC-UC-004-01 | T-013, T-014, T-015 / T-032 |
| AC-UC-004-02 | T-013, T-015 / T-030, T-032 |
| AC-UC-004-03 | T-008, T-015, T-022 / T-032 |
| AC-UC-004-04 | T-013, T-015, T-022 / T-032 |
| AC-UC-004-05 | T-013, T-015 / T-037, T-032 |
| AC-UC-005-01 | T-008, T-017, T-022 / T-032 |
| AC-UC-005-02 | T-017, T-022 / T-030, T-032 |
| AC-UC-005-03 | T-017, T-022 / T-030, T-032 |
| AC-UC-005-04 | T-017, T-018 / T-030, T-032 |
| AC-UC-005-05 | T-017, T-018 / T-030, T-032 |
| AC-UC-006-01 | T-017, T-024, T-022 / T-026, T-032 |
| AC-UC-006-02 | T-024 / T-026, T-032 |
| AC-UC-006-03 | T-019, T-025 / T-026, T-033, T-032 |
| AC-UC-006-04 | T-017, T-019, T-025 / T-026, T-032 |
| AC-UC-007-01 | T-014, T-019, T-025 / T-033, T-032 |
| AC-UC-007-02 | T-019 / T-032 |
| AC-UC-007-03 | T-018, T-019 / T-032 |
| AC-UC-007-04 | T-011, T-019 / T-030, T-033 |
| AC-UC-007-05 | T-019 / T-033 |
| AC-UC-007-06 | T-019, T-025 / T-026, T-033 |
| AC-UC-007-07 | T-019, T-021 / T-032 |
| AC-UC-008-01 | T-019, T-020 / T-033, T-032 |
| AC-UC-008-02 | T-020, T-023 / T-032 |
| AC-UC-008-03 | T-020 / T-037, T-032 |
| AC-UC-008-04 | T-020, T-038 / T-037, T-032 |
| AC-UC-009-01 | T-027 / T-032 |
| AC-UC-009-02 | T-027 / T-032 |
| AC-UC-009-03 | T-019, T-027 / T-030, T-032 |
| AC-UC-009-04 | T-019, T-020, T-027 / T-033, T-032 |
| AC-UC-010-01 | T-008, T-021, T-023 / T-032 |
| AC-UC-010-02 | T-021, T-023 / T-032 |
| AC-UC-010-03 | T-008, T-021 / T-031, T-034, T-032 |
| AC-UC-010-04 | T-021, T-023 / T-037, T-032 |
| AC-UC-011-01 | T-011, T-012, T-016 / T-032 |
| AC-UC-011-02 | T-011, T-012, T-016 / T-032 |
| AC-UC-011-03 | T-011, T-012, T-016 / T-031, T-034, T-032 |
| AC-UC-011-04 | T-008, T-012 / T-031, T-034 |
| AC-UC-011-05 | T-011, T-012, T-016 / T-030, T-032 |
| AC-UC-012-01 | T-008, T-016, T-021 / T-032 |
| AC-UC-012-02 | T-008, T-021 / T-031, T-034 |
| AC-UC-012-03 | T-016, T-021 / T-037, T-032 |
| AC-UC-013-01 | T-009, T-016 / T-032 |
| AC-UC-013-02 | T-009, T-016 / T-032 |
| AC-UC-013-03 | T-008, T-009 / T-031, T-034 |
| AC-UC-013-04 | T-009, T-016 / T-032 |
| AC-UC-014-01 | T-008 / T-031, T-034 |
| AC-UC-014-02 | T-006, T-008, T-009 / T-031, T-034 |
| AC-UC-014-03 | T-008, T-021 / T-031, T-034, T-032 |
| AC-UC-014-04 | T-008 / T-031, T-034, T-037 |
| AC-UC-015-01 | T-021, T-023 / T-037, T-032 |
| AC-UC-015-02 | T-020 / T-037, T-032 |
| AC-UC-015-03 | T-015, T-022, T-023 / T-037, T-032 |
| AC-UC-015-04 | T-008, T-016, T-021 / T-031, T-037 |
| AC-UC-015-05 | T-017 / T-037, T-032 |
| AC-UC-015-06 | T-020 / T-037, T-032 |
| AC-UC-015-07 | T-020, T-038 / T-037, T-032 |

**Coverage statement:** 32/32 FR, 10/10 NFR, 13/13 PERM, 12/12 BR, 14/14 CON, 12/12 EX (with deferred EX items explicitly not implemented), and 65/65 ACs map to at least one task. No deferred behavior has been converted into an implementation task or invented acceptance criterion.
