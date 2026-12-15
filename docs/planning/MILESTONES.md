# Milestones — Railway Ticket Booking System

**Version:** Planning draft v0.1  
**Status:** Proposed for approval. Milestones are dependency gates, not calendar deadlines.  
**Sources:** `EPICS.md`, `TASK_BREAKDOWN.md`, `DEPENDENCY_MAP.md`, and the approved product/architecture/database/API baselines listed in `EPICS.md`.

---

## 1. Milestone principles

| Rule | Application |
|---|---|
| No invented dates | No start date, end date, sprint number or duration is asserted because team capacity, availability and sprint length are unknown. |
| Measurable exit conditions | Every milestone ends only when named artifacts exist and named checks pass. |
| Dependency-based order | M0 → M1 → M2 → M3 → M4 → M5 follows task predecessors. Work inside a milestone may run in parallel where `DEPENDENCY_MAP.md` permits. |
| Release gate | M5 is the MVP release milestone. It cannot be entered until all earlier gates and operational conditions pass. |
| Deferred scope stays deferred | No milestone claims completion of holds, cancellation, refund workflow, automatic refund, in-app refund tracking, waitlist, seat identity, route topology or capacity editing. |
| Relative position is not duration | The "relative position" column is the earliest finish point in uncalibrated relative points under unlimited parallelism. It is a path indicator only. |

---

## 2. Milestone portfolio

| Milestone | Name | Purpose | Tasks exiting here | Relative position* | Release gate |
|---|---|---|---|---:|---|
| M0 | Decision readiness | Unblock safe design and implementation | T-001 | 3 | No |
| M1 | Foundation and environment readiness | Two deployables, contracts, data schema, test harness, secrets and pipelines exist | T-002, T-003, T-004, T-005, T-028, T-029, T-036, T-040, T-041 | 14 | No |
| M2 | Core product slice | Identity, roles, catalog, advisory availability, admin/staff capabilities and pending booking work end-to-end | T-006–T-018 | 34 | No |
| M3 | Correctness and payment slice | Verified payment success, atomic confirmation, paid-unconfirmed outcome, checkout, replay evidence and email exist | T-019, T-020, T-022, T-024, T-025, T-026, T-027, T-033 | 51 | No |
| M4 | Verification and hardening | History/outcome UI, full AC suite, contract/security/absence checks and operational runbook pass | T-021, T-023, T-030, T-031, T-032, T-034, T-037, T-038, T-039 | 57 | No |
| M5 | MVP release | UAT, smoke rehearsal and controlled production release with rollback available | T-035, T-042, T-043 | 63 | **Yes** |

\*Relative position uses `EST-A-01` points and the assumptions in `DEPENDENCY_MAP.md` section 4.1. It is not a duration, date or throughput claim.

---

## 3. Milestone definitions

### M0 — Decision readiness

**Entry condition:** Planning draft accepted for execution; approved v2 baseline remains authoritative.

**Scope:** T-001.

**Exit conditions — all must be true:**

1. Every `PLAN-D-01`–`PLAN-D-12` item has either a resolution or a named owner and "needed before" milestone.
2. Approved conservative stances are recorded: no date field on `trains`; opaque booking reference; non-success provider status is `NO_OP` with logging only; no email retry; no in-app refund tracking; no duplicate-submission product deduplication.
3. The missing `TEST_STRATEGY.md` has an assigned owner and target location (`PLAN-D-06`).
4. Product owner confirms that no deferred item has been converted into MVP behavior.
5. Inputs needed by T-004 and T-019 are explicitly unblocked or flagged as release risks.

**Evidence:** Decision log/addendum; signed scope confirmation; updated assumptions register.

**Failure condition:** Any decision needed for schema, reference format, provider verification or initial Admin remains unowned after M0; escalate rather than invent a behavior.

---

### M1 — Foundation and environment readiness

**Entry condition:** M0 exit achieved.

**Scope:** T-002, T-003, T-004, T-005, T-028, T-029, T-036, T-040, T-041.

**Exit conditions — all must be true:**

1. Both deployables exist: Next.js TypeScript client and TypeScript server, with shared Zod/OpenAPI-aligned contracts.
2. A clean checkout passes format, lint, typecheck, build and test commands; no secret values exist in Git or logs.
3. Atlas transaction-capable database is provisioned per environment; `trains`, `bookings`, `payments` validators and indexes match `INDEX_STRATEGY.md`; no TTL index exists; Better Auth adapter indexes are verified or pre-created.
4. Structured logging baseline emits required events with `requestId` and passes redaction tests.
5. `TEST_STRATEGY.md` exists and defines coverage policy for all 65 ACs, concurrency and permission matrix gates, and explicit exclusion of deferred behaviors.
6. Test harness, Atlas test database, fixtures, email stub and provider simulator run from clean checkout and CI.
7. Secrets inventory, two Vercel pipelines with preview/production behavior, and database rollout/rollback procedure exist.

**Evidence:** CI run, index/validator verification report, contract-to-OpenAPI check, log redaction test report, test strategy document, pipeline configuration, deployment runbook.

**Failure condition:** Contracts drift from `openapi.yaml`; transactions are unavailable; a secret is exposed; or test strategy remains missing.

---

### M2 — Core product slice

**Entry condition:** M1 exit achieved.

**Scope:** T-006–T-018.

**Exit conditions — all must be true:**

1. Passenger registration and login work; role is server-assigned and persisted; client-supplied role claims are ignored.
2. Full `PERM-001`–`PERM-013` matrix behavior is implemented through a single server-side guard, with 401/403/404 mapping and passenger ownership scoping.
3. Operator/Admin can create and update trains; capacity is always 100; capacity change attempts return `403 CAPACITY_CHANGE_FORBIDDEN`; confirmed bookings are unaffected by later train edits.
4. Guest can search trains and view details without login; all required fields render with Bangladesh timezone and BDT; remaining seats are derived and marked advisory; no write or cache occurs.
5. Authenticated Passenger can submit a booking with quantity `1..R` and exactly one name per ticket; accepted booking is `PENDING_PAYMENT` with no reference, capacity change, hold or email.
6. Idempotency key replay returns the original pending response with `Idempotency-Replayed: true`; reuse with a different body returns `409 IDEMPOTENCY_KEY_REUSE`.
7. Initial Admin bootstrap runbook exists and is executable without a public bootstrap endpoint.
8. No seat class/number/coach, segment, hold, cancellation, refund, waitlist or staff booking mutation exists in API, UI or storage.

**Evidence:** API test results, permission matrix results, UI walkthrough record, pending-booking database snapshot, admin bootstrap runbook review.

**Failure condition:** Any capacity decrement occurs before verified payment success; any client role input is honored; any excluded capability appears.

**Known incomplete at M2:** No provider success processing, confirmation, email, history UI or final acceptance suite yet.

---

### M3 — Correctness and payment slice

**Entry condition:** M2 exit achieved; `PLAN-D-02` and `PLAN-D-04` resolved; Atlas transaction capability demonstrated.

**Scope:** T-019, T-020, T-022, T-024, T-025, T-026, T-027, T-033.

**Exit conditions — all must be true:**

1. Verified provider success for a pending booking is processed through a single atomic transaction across `payments`, `trains` and `bookings`.
2. Conditional capacity guard increments `trains.confirmedCount` only when `confirmedCount + quantity <= capacity`; confirmed tickets never exceed 100.
3. One-seat/two-success concurrency test confirms exactly one booking; the other becomes `PAID_UNCONFIRMED`; final count is 100.
4. Duplicate IPN/callback delivery produces exactly one terminal outcome, one payment record, no duplicate capacity increment and at most one email.
5. Unverified or tampered provider notification returns `401 PROVIDER_VERIFICATION_FAILED` with no database writes; verified anomalies return `200` no-op and are logged.
6. Non-success provider statuses produce no confirmation, reference, capacity change or email; no user-facing behavior is invented.
7. `PAID_UNCONFIRMED` displays exactly: `Ticket is not available anymore. Your money will be refunded in 48 hours.` No refund is initiated and no reference, ticket or email is produced.
8. Sandbox replay evidence covers callback-first, IPN-first, duplicate IPN, duplicate callback, both and unknown transaction cases.
9. Confirmation email is sent only after commit for `CONFIRMED`, to the registered address, with reference, train details, passenger names and total paid matching the booking record.
10. Passenger booking/payment UI hands off to hosted checkout without collecting card details.

**Evidence:** Transaction test report, write-conflict injection evidence, replay report, email content comparison, log samples, sandbox configuration record.

**Failure condition:** Any partial state after abort, duplicate confirmation, oversell, email before commit, or unverified write blocks M3.

---

### M4 — Verification and hardening

**Entry condition:** M3 exit achieved.

**Scope:** T-021, T-023, T-030, T-031, T-032, T-034, T-037, T-038, T-039.

**Exit conditions — all must be true:**

1. Passenger history/detail APIs and screens show only owned bookings; another passenger's booking request returns `404` with no restricted data.
2. Staff booking views show all bookings read-only; no edit, cancel, refund or create-booking action exists.
3. Confirmed detail/history views show reference, train details, passenger names, total paid and status; no seat number, coach, class, separate ticket number, cancellation, refund or waitlist action.
4. All 65 acceptance criteria are mapped to passing automated tests or signed manual steps in the AC coverage report.
5. AC-UC-008-02 exact text is asserted; AC-UC-007-05 concurrency evidence is attached; AC-UC-014-01 full permission matrix passes.
6. Contract tests show every `openapi.yaml` operation matches implementation; error envelopes and codes match the approved API design.
7. Security verification shows no client-supplied authority accepted, no mass assignment of `role`, `status`, `capacity`, `confirmedCount` or `bookingReference`, and no secret/card/PII leakage.
8. Capability-absence verification shows no route, field, UI control, status value or collection for excluded capabilities.
9. Paid-but-unconfirmed manual refund runbook is published with owner and escalation path; it explicitly states refund is outside the application.
10. Monitoring signals are visible for callback verification failures, duplicate callbacks, write conflicts, confirmation failures, email failures and repeated sign-in failures; no SLO values are invented.

**Evidence:** AC coverage report, unit coverage report, contract/authorization results, E2E report, security report, absence checklist, runbook, monitoring queries.

**Failure condition:** Any P0/P1 defect remains open; any AC lacks evidence; any deferred behavior was implemented; or refund handling is represented as an in-app workflow.

---

### M5 — MVP release

**Entry condition:** M4 exit achieved; `PLAN-D-03` initial Admin bootstrap completed; provider and email production configuration verified.

**Scope:** T-035, T-042, T-043.

**Exit conditions — all must be true:**

1. Product owner has executed or witnessed approved acceptance scenarios and signed UAT record; all P0/P1 defects are resolved or formally accepted.
2. Release smoke suite passes on preview with production-like configuration for search, booking, hosted checkout, provider callback, confirmation, refund notice and staff login.
3. Paid-but-unconfirmed path in rehearsal shows exact message, produces no email/reference/ticket, and no automatic refund.
4. Initial Admin exists and can perform staff acceptance steps through the approved bootstrap procedure.
5. Manual refund runbook is published and acknowledged by its owner.
6. Rollback procedure has been rehearsed in preview and is available for the production release window.
7. Production deployment of both Vercel projects completes; production smoke passes; critical logs are reviewed.
8. Release record lists deployed artifacts, configuration version, verification evidence, approvals and rollback decision log.

**Evidence:** UAT sign-off, smoke rehearsal report, go/no-go checklist, release record, rollback record, production smoke evidence.

**MVP release declaration:** M5 is the only milestone that permits production release. If any gate fails, the release is blocked; no task is added to fake a workaround for a deferred capability.

---

## 4. Milestone acceptance checklist

| Check | M0 | M1 | M2 | M3 | M4 | M5 |
|---|:--:|:--:|:--:|:--:|:--:|:--:|
| Approved scope unchanged | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| No deferred capability implemented | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| All task DoDs for milestone met | — | ✓ | ✓ | ✓ | ✓ | ✓ |
| Traceability still complete | — | ✓ | ✓ | ✓ | ✓ | ✓ |
| Transaction/capacity evidence | — | — | pending | ✓ | ✓ | ✓ |
| All 65 ACs evidenced | — | — | — | partial | ✓ | ✓ |
| Security/absence checks pass | — | partial | partial | partial | ✓ | ✓ |
| Operational runbooks published | — | partial | partial | partial | ✓ | ✓ |
| Production release allowed | — | — | — | — | — | ✓ |

---

## 5. What a milestone does **not** mean

- It does not imply a date, sprint number, staffing level or duration.
- It does not approve a deferred product behavior.
- It does not allow skipping a predecessor because a later milestone appears more urgent.
- It does not replace the DoD of individual tasks; it aggregates them into release-level evidence.
- It does not assert performance, uptime, accessibility, retention or audit targets while `PLAN-D-08` remains unresolved.

---

## 6. Relationship to other planning documents

- `EPICS.md` — functional grouping behind each milestone.
- `TASK_BREAKDOWN.md` — task DoDs and requirement/AC traceability.
- `DEPENDENCY_MAP.md` — predecessor graph, slack and gate ownership.
- `PROJECT_TIMELINE.md` — dependency sequence, symbolic timeline scenarios, risks and parallelization.
