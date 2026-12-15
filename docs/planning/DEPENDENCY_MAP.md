# Dependency Map — Railway Ticket Booking System

**Version:** Planning draft v0.1  
**Status:** Proposed for approval. This is a dependency-based execution map, not a schedule commitment.  
**Sources:** `EPICS.md`, `TASK_BREAKDOWN.md`, and the approved product/architecture/database/API baselines listed there.

---

## 1. Purpose and reading rules

This document shows:

1. hard task predecessors derived from `TASK_BREAKDOWN.md`;
2. decision, credential and operational gates that can stop work without changing task effort;
3. the critical path and near-critical branches under a stated assumption;
4. work that can run in parallel;
5. bottlenecks and dependency change-control rules.

| Term | Meaning here |
|---|---|
| Hard predecessor | A task cannot meet its DoD until the predecessor exists. Example: `T-019` cannot implement a payment-success transaction before `T-017` creates pending bookings and `T-018` defines their persistence. |
| Gate | A non-code condition that must be satisfied before work can start or release can happen. Gates are not effort estimates. |
| Relative point | Uncalibrated size unit from `EST-A-01`. It is used only to compare paths, never as a date or duration. |
| ES / EF | Earliest start / earliest finish in relative points, assuming unlimited qualified workers and no gate delay. |
| LS / LF | Latest start / latest finish before the final `T-043` finish is delayed. |
| Slack | `LS - ES`. Zero means critical under the stated assumption. Non-zero is the maximum relative-point delay before the final task is affected. |

> **No team capacity, sprint length, calendar duration or deadline is known.** All numeric path values below are relative-point positions, not days/weeks.

---

## 2. Dependency types

| Type | Examples | Treatment |
|---|---|---|
| Decision gate | `PLAN-D-01` train vs dated service; `PLAN-D-02` reference format; `PLAN-D-03` initial Admin bootstrap; `PLAN-D-04` SSLCommerz verification fields; `PLAN-D-05` email provider; `PLAN-D-09` minimal fields | Recorded in `T-001`; must be resolved before the affected task freezes its contract/schema. Unresolved decisions are not silently answered. |
| Technical hard dependency | Schema before repository; guard before protected endpoints; booking before payment success; provider verification before confirmation dispatch | Encoded as predecessors in the task index below. |
| Verification dependency | `T-029` harness before test suites; `T-032` E2E before UAT; `T-033` concurrency before UAT/release | Test evidence is a release gate, not optional follow-up work. |
| External dependency | Atlas transaction-capable cluster, SSLCommerz sandbox, email provider/sender domain, product owner UAT availability | Treated as a gate; waiting time is excluded from effort. |
| Operational release dependency | `T-010` initial Admin bootstrap, `T-038` manual refund runbook, `T-043` rollback availability | Required for MVP release even when code is complete. |

---

## 3. Hard predecessor/successor index

Successors are derived directly from the predecessor column.

| Task | Effort | Hard predecessors | Successors | Milestone |
|---|---:|---|---|---|
| T-001 Resolve blocking decisions | 3 | — | T-002, T-004, T-028, T-036 | M0 |
| T-002 Scaffold deployables and CI | 3 | T-001 | T-003, T-004, T-005, T-029, T-036, T-040 | M1 |
| T-003 Shared contracts and OpenAPI | 3 | T-002 | T-006, T-007, T-008, T-012, T-013, T-015, T-017, T-022, T-024, T-031, T-040 | M1 |
| T-004 Atlas schema, validators, indexes | 5 | T-001, T-002 | T-006, T-011, T-013, T-018, T-029, T-041 | M1 |
| T-005 Structured logging baseline | 2 | T-002 | T-019, T-025, T-027, T-034, T-039 | M1 |
| T-006 Better Auth server-owned roles | 5 | T-003, T-004 | T-007, T-008, T-009, T-010, T-027 | M2 |
| T-007 Registration and login | 3 | T-003, T-006 | — | M2 |
| T-008 Permission enforcement layer | 5 | T-003, T-006 | T-009, T-012, T-013, T-017, T-021, T-031, T-034 | M2 |
| T-009 Admin user/role management | 3 | T-006, T-008 | T-016 | M2 |
| T-010 Initial Admin bootstrap runbook | 2 | T-006 | T-038, T-043 | M2 / M5 gate |
| T-011 Train model and capacity invariant | 3 | T-004 | T-012, T-013, T-014, T-018, T-030 | M2 |
| T-012 Staff train management API | 3 | T-003, T-008, T-011 | T-016, T-031 | M2 |
| T-013 Public search/detail API | 5 | T-003, T-004, T-008, T-011 | T-014, T-015, T-031 | M2 |
| T-014 Advisory availability API | 2 | T-011, T-013 | T-017 | M2 |
| T-015 Public search/detail screens | 3 | T-003, T-013 | T-016, T-022, T-023 | M2 |
| T-016 Staff screens and role UI | 5 | T-009, T-012, T-015 | T-032, T-037 | M2 |
| T-017 Booking submission use case | 5 | T-003, T-008, T-014, T-018 | T-019, T-021, T-022, T-024, T-030, T-031 | M2 |
| T-018 Booking persistence and indexes | 3 | T-004, T-011 | T-017, T-019, T-021 | M2 |
| T-019 Atomic payment-success transaction | 8 | T-005, T-017, T-018 | T-020, T-025, T-027, T-033 | M3 |
| T-020 Paid-unconfirmed outcome | 3 | T-019 | T-023, T-038 | M3 |
| T-021 Booking history/detail API | 3 | T-008, T-017, T-018 | T-023, T-031, T-037 | M4 |
| T-022 Passenger booking/payment UI | 3 | T-003, T-015, T-017, T-024 | T-032 | M3 |
| T-023 Booking outcome/history UI | 5 | T-015, T-020, T-021 | T-032, T-037 | M4 |
| T-024 SSLCommerz checkout initiation | 5 | T-003, T-017 | T-022, T-025 | M3 |
| T-025 IPN/callback and hash verification | 5 | T-005, T-019, T-024 | T-026, T-031, T-032, T-033, T-034, T-039 | M3 |
| T-026 Sandbox replay verification | 3 | T-025, T-029 | — | M3 |
| T-027 Confirmation email adapter | 3 | T-005, T-006, T-019 | T-032, T-039 | M3 |
| T-028 Create TEST_STRATEGY.md | 2 | T-001 | T-029 | M1 |
| T-029 Test harness and provider simulator | 3 | T-002, T-004, T-028 | T-026, T-030, T-031, T-032, T-033, T-034, T-037 | M1 |
| T-030 Unit/domain invariant tests | 3 | T-011, T-017, T-029 | — | M4 |
| T-031 API contract/authorization tests | 5 | T-003, T-008, T-012, T-013, T-017, T-021, T-025, T-029 | — | M4 |
| T-032 E2E suite for all 65 ACs | 8 | T-016, T-022, T-023, T-025, T-027, T-029 | T-035, T-042 | M4 |
| T-033 Concurrency/idempotency tests | 5 | T-019, T-025, T-029 | T-035 | M3 |
| T-034 Security verification | 3 | T-005, T-008, T-025, T-029 | T-035 | M4 |
| T-035 UAT and acceptance sign-off | 3 | T-032, T-033, T-034 | T-043 | M5 |
| T-036 Secrets and environment config | 3 | T-001, T-002 | T-040, T-041 | M1 |
| T-037 Capability-absence verification | 2 | T-016, T-021, T-023, T-029 | — | M4 |
| T-038 Manual refund runbook | 2 | T-010, T-020 | T-042, T-043 | M4 / M5 gate |
| T-039 Monitoring signals | 2 | T-005, T-025, T-027 | — | M4 |
| T-040 Vercel web/API pipelines | 5 | T-002, T-003, T-036 | T-042 | M1 |
| T-041 Database rollout procedure | 3 | T-004, T-036 | — | M1 |
| T-042 Release smoke suite and rehearsal | 3 | T-032, T-038, T-040 | T-043 | M5 |
| T-043 MVP production release and rollback | 3 | T-010, T-035, T-038, T-042 | — | M5 |

---

## 4. Critical path and path positions

### 4.1 Assumption

The following path analysis assumes:

- all listed hard predecessors are respected;
- qualified workers are unlimited, so independent tasks can start at their earliest start;
- no external gate delay occurs;
- effort values are the relative points from `TASK_BREAKDOWN.md`.

It does **not** assume a team size, sprint length, calendar duration or deadline.

### 4.2 Zero-slack chains

Two final zero-slack chains converge at `T-043`:

**Chain A — verification/UAT branch**

`T-001` → `T-002` → `T-004` → `T-006` → `T-008` → `T-013` → `T-014` → `T-017` → `T-019` → `T-020` → `T-023` → `T-032` → `T-035` → `T-043`

**Chain B — release rehearsal branch**

`T-001` → `T-002` → `T-004` → `T-006` → `T-008` → `T-013` → `T-014` → `T-017` → `T-019` → `T-020` → `T-023` → `T-032` → `T-042` → `T-043`

Both chains reach the final release at relative position **63**. The shared prefix through `T-032` is the true critical spine; from `T-032` onward, UAT (`T-035`) and smoke rehearsal (`T-042`) must both finish before `T-043`.

### 4.3 Path-position and slack table

| Task | ES | EF | LS | LF | Slack | Interpretation |
|---|---:|---:|---:|---:|---:|---|
| T-001 | 0 | 3 | 0 | 3 | 0 | Critical: decisions gate everything. |
| T-002 | 3 | 6 | 3 | 6 | 0 | Critical: scaffold gates contracts/schema. |
| T-004 | 6 | 11 | 6 | 11 | 0 | Critical: data foundation gates auth/catalog/booking. |
| T-006 | 11 | 16 | 11 | 16 | 0 | Critical: auth/roles gate permission layer. |
| T-008 | 16 | 21 | 16 | 21 | 0 | Critical: guard gates protected APIs. |
| T-013 | 21 | 26 | 21 | 26 | 0 | Critical: search/detail gates availability. |
| T-014 | 26 | 28 | 26 | 28 | 0 | Critical: advisory availability gates booking submission. |
| T-017 | 28 | 33 | 28 | 33 | 0 | Critical: pending booking gates payment success. |
| T-019 | 33 | 41 | 33 | 41 | 0 | Critical and largest single task (XL). |
| T-020 | 41 | 44 | 41 | 44 | 0 | Critical: outcome gates UI/release runbook. |
| T-023 | 44 | 49 | 44 | 49 | 0 | Critical: outcome UI gates E2E suite. |
| T-032 | 49 | 57 | 49 | 57 | 0 | Critical: E2E gates UAT and smoke rehearsal. |
| T-035 | 57 | 60 | 57 | 60 | 0 | Critical: UAT gates release. |
| T-042 | 57 | 60 | 57 | 60 | 0 | Critical: smoke rehearsal gates release. |
| T-043 | 60 | 63 | 60 | 63 | 0 | Final release task. |
| T-003 | 6 | 9 | 8 | 11 | 2 | Small slack; contract drift can quickly become critical. |
| T-025 | 41 | 46 | 44 | 49 | 3 | Provider endpoints are near-critical; delays affect tests. |
| T-027 | 41 | 44 | 46 | 49 | 5 | Email adapter must be ready before E2E. |
| T-024 | 33 | 38 | 39 | 44 | 6 | Checkout initiation lies just off critical spine. |
| T-033 | 46 | 51 | 52 | 57 | 6 | Concurrency tests must finish before UAT. |
| T-011 | 11 | 14 | 18 | 21 | 7 | Train model has modest scheduling flexibility. |
| T-021 | 33 | 36 | 41 | 44 | 8 | History API can trail core payment chain. |
| T-022 | 38 | 41 | 46 | 49 | 8 | Booking UI can use mocks until checkout exists. |
| T-034 | 46 | 49 | 54 | 57 | 8 | Security verification must finish before UAT. |
| T-018 | 14 | 17 | 25 | 28 | 11 | Booking persistence can precede submission work. |
| T-038 | 44 | 46 | 55 | 57 | 11 | Runbook can be prepared once outcome exists. |
| T-031 | 46 | 51 | 58 | 63 | 12 | Contract/auth tests must pass before release evidence is complete. |
| T-037 | 49 | 51 | 61 | 63 | 12 | Absence checks must pass before release evidence is complete. |
| T-026 | 46 | 49 | 60 | 63 | 14 | Sandbox replay evidence is release evidence. |
| T-015 | 26 | 29 | 41 | 44 | 15 | Public screens can be built against mocks. |
| T-016 | 29 | 34 | 44 | 49 | 15 | Staff screens have slack but gate E2E staff journeys. |
| T-039 | 46 | 48 | 61 | 63 | 15 | Monitoring is P2 but still pre-release. |
| T-009 | 21 | 24 | 41 | 44 | 20 | Admin API can trail core catalog work. |
| T-012 | 21 | 24 | 41 | 44 | 20 | Staff APIs can trail public APIs. |
| T-005 | 6 | 8 | 31 | 33 | 25 | Logging baseline is early foundation but not on shortest path. |
| T-030 | 33 | 36 | 60 | 63 | 27 | Unit tests can run incrementally. |
| T-029 | 11 | 14 | 46 | 49 | 35 | Harness should start early to avoid verification queue. |
| T-010 | 16 | 18 | 53 | 55 | 37 | Bootstrap runbook is a late release gate. |
| T-028 | 3 | 5 | 44 | 46 | 41 | Missing test strategy should be written early despite slack. |
| T-036 | 6 | 9 | 49 | 52 | 43 | Secrets config can be done early; not on shortest path. |
| T-040 | 9 | 14 | 52 | 57 | 43 | Pipelines can be built early; gate smoke rehearsal. |
| T-007 | 16 | 19 | 60 | 63 | 44 | Login UI can trail server auth/guard work. |
| T-041 | 11 | 14 | 60 | 63 | 49 | DB rollout procedure can be prepared early. |

> Slack is not permission to postpone indefinitely: low-slack tasks near `T-025`/`T-032` and all release gates should be monitored actively.

---

## 5. Gate map

| Gate | Required before | Owner (proposed) | Failure effect |
|---|---|---|---|
| `PLAN-D-01` train vs dated service resolved | Freezing `T-004` schema and `T-011`/`T-013` search semantics | Product + architecture | Rework of train identity, indexes and search queries; blocking for correct date behavior. |
| `PLAN-D-02` booking reference approach resolved | `T-018` indexes and `T-019` confirmation | Product + backend | Reference generation/uniqueness rework; risk to AC-UC-007-03. |
| `PLAN-D-03` initial Admin bootstrap approved | `T-010`, release `T-043` | Product + operations | No verified Admin for staff acceptance; release blocked. |
| `PLAN-D-04` SSLCommerz sandbox credentials and hash fields | `T-024`, `T-025`, `T-026` | Backend + operations | Cannot verify hosted checkout or provider notifications; M3 blocked. |
| `PLAN-D-05` email provider/sender chosen | `T-027` | Product + backend | Email adapter work cannot be finalized. |
| `PLAN-D-06` test strategy owner assigned | `T-028`, `T-029` | QA/engineering lead | Missing approved test policy for 65 ACs. |
| `PLAN-D-07` team capacity/availability known | Any calendar conversion or sprint formation | Engineering lead | No valid dates or sprint commitments can be made. |
| `PLAN-D-08` deferred NFR targets resolved | Exit criteria beyond product ACs | Product + operations | No performance/uptime/accessibility/retention acceptance baseline. |
| `PLAN-D-09` minimal fields and formatting rules | `T-007`, `T-013`, `T-015` | Product | UI/API validation rework; does not change core AC behavior. |
| `PLAN-D-11` Sentry decision | `T-039` | Operations | Optional monitoring path remains unresolved; Vercel Logs is default. |
| Atlas transaction-capable cluster available | `T-004`, `T-019`, `T-033` | Platform/backend | M1/M3 correctness gates cannot be demonstrated. |
| UAT availability | `T-035` | Product owner | Release blocked. |

---

## 6. Parallelization map

### 6.1 Early parallel lanes after foundations

| Lane | Tasks | Can start after | Note |
|---|---|---|---|
| Backend core | T-006 → T-008 → T-011/T-013 → T-017 → T-019 | T-003/T-004 | This is the critical spine; protect it from interruption. |
| Frontend public/staff | T-015, T-016, T-022, T-023 | T-003 plus shared contracts/mocks | `PLAN-A-02` assumes UI can be built before every backend endpoint is complete. |
| Testing enablement | T-028 → T-029, then T-030/T-033/T-034 | T-001/T-002/T-004 | Starting early reduces late verification queue; T-033 still needs T-019/T-025. |
| Payments | T-024 → T-025 → T-026 | T-003/T-017/T-019 | Provider credentials are an external gate. |
| Notifications | T-027 | T-005/T-006/T-019 | Adapter can be built behind an interface before provider choice is final if `PLAN-D-05` is late. |
| Operations/deployment | T-036, T-040, T-041 | T-001/T-002/T-003/T-004 | Can be done early; gates T-042 smoke rehearsal. |
| Documentation/operations | T-010, T-038 | T-006/T-020 | No product feature added; required release gates. |

### 6.2 Safe overlap rules

1. Frontend may render from shared Zod contracts and provider simulators, but acceptance may only be claimed against the real API behavior.
2. Test harness work may start before feature completion, but no AC may be marked passed until the corresponding implementation task meets its DoD.
3. Email and provider SDKs stay behind adapters so provider configuration does not leak into domain modules.
4. Only `T-019` may increment `trains.confirmedCount`; parallel work must not add alternate write paths.
5. No task may implement a deferred capability to "unblock" another task. Escalate through `T-001`/`PLAN-D` instead.

---

## 7. Bottlenecks and mitigation

| Bottleneck | Why it matters | Mitigation / monitoring |
|---|---|---|
| `T-001` decision resolution | Gates schema, reference format, bootstrap and provider work | Resolve `PLAN-D-01`–`PLAN-D-05` first; keep unresolved items visible in decision log. |
| `T-019` atomic confirmation | XL task; all correctness ACs converge here | Treat as single-owner critical work; review transaction boundary before coding; keep capacity increment in one service; `T-033` evidence required. |
| `T-025` provider verification | Near-critical and externally gated | Obtain sandbox credentials early; use simulator while credentials are pending; never bypass hash verification. |
| `T-032` 65-AC E2E suite | Gates both UAT and smoke rehearsal | Build suite incrementally via `T-029`; map AC IDs as implementations land; do not leave all coverage to the end. |
| `T-023` outcome UI | Critical because it gates E2E; exact refund text must be correct | Use the single server-side constant from `T-003`; assert exact text in `T-032`. |
| `PLAN-D-07` capacity unknown | Blocks sprints, dates and staffing statements | Keep dependency waves; convert with measured throughput only when known. |
| External refund process | Manual, outside product, but release-critical | Publish `T-038` before release; do not add in-app tracking. |

---

## 8. Change control

If a dependency changes:

1. update `TASK_BREAKDOWN.md` task predecessor field and this map in the same change;
2. recompute ES/EF/slack using the same relative-point assumptions;
3. check whether any of the 65 ACs or 32 FRs lose a task mapping;
4. check whether an excluded capability was introduced; if so, reject the change unless a new approved baseline exists;
5. update `MILESTONES.md` measurable exit condition if the change moves a release gate;
6. do not silently convert a `PLAN-D` decision into implementation behavior.

---

## 9. Relationship to other planning documents

- `EPICS.md` — functional grouping and scope boundaries.
- `TASK_BREAKDOWN.md` — task definitions, ownership of deliverables and traceability.
- `MILESTONES.md` — measurable completion conditions and gates.
- `PROJECT_TIMELINE.md` — dependency sequence, symbolic scenarios, risks and parallelization.
