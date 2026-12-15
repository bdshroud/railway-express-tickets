# Project Timeline — Railway Ticket Booking System

**Version:** Planning draft v0.1  
**Status:** Proposed for approval. This document is dependency-based and contains **no dates, sprint commitments or invented team capacity**.  
**Sources:** `EPICS.md`, `TASK_BREAKDOWN.md`, `DEPENDENCY_MAP.md`, `MILESTONES.md`, and the approved product/architecture/database/API baselines listed in `EPICS.md`.

---

## 1. Purpose and constraints

This timeline answers:

- in what order work must happen;
- which milestones gate the MVP release;
- what can run in parallel;
- which gates can delay work regardless of effort;
- how to convert relative points into a calendar timeline **after** real capacity is known.

It deliberately does **not** answer:

- start/end dates;
- sprint numbers or sprint lengths;
- hours/days per task;
- deadlines, cost or staffing commitments.

Reason: no sprint duration, team composition, availability, historical velocity or deadline was provided. Creating any of those values would be an invented planning fact.

---

## 2. Planning units and formulas

| Symbol | Meaning | Known now? |
|---|---|---|
| `P` | A relative point from `EST-A-01` (`XS=1`, `S=2`, `M=3`, `L=5`, `XL=8`). | Yes: 156 total points across 43 tasks. |
| `C` | Longest dependency path length in relative points. | Yes: 63 points under unlimited parallelism and no gate delay. |
| `r` | Measured throughput of one engineer in points per chosen calendar unit, net of normal availability. | **No.** Must be measured or calibrated. |
| `n` | Number of engineers actually assigned. | **No.** |
| `a` | Availability fraction of assigned engineers (e.g., leave, meetings, support load). | **No.** |
| `o` | Coordination/rework overhead fraction for parallel work. | **No.** |
| `G` | Sum of external gate waits (decisions, credentials, UAT, provider approvals). | **No.** |

**Conversion formulas — apply only after values are known:**

- Effective parallel capacity: `C_eff = n × r × a × (1 - o)`
- Single-threaded dependency lower bound: `C / r_c`, where `r_c` is the throughput of the engineer assigned to the critical chain
- Total-scope lower bound: `156 / C_eff`
- Approximate elapsed dependency sequence: `max(C / r_c, 156 / C_eff) + G`
- Milestone relative position `p`: earliest finish at `p / r_c` under the same assumptions; this is a path indicator, not a milestone date.

These formulas are scenario machinery, not forecasts. `r`, `n`, `a`, `o` and `G` must not be guessed.

---

## 3. Dependency-based sequence

### 3.1 Wave sequence

| Wave | Gate to enter | Work in wave | Gate to leave | Milestone exit |
|---|---|---|---|---|
| W0 | Planning accepted | T-001 decision/stance resolution | M0 exit: decisions owned, deferred scope confirmed | M0 |
| W1 | M0 exit | T-002, T-003, T-004, T-005, T-028, T-029, T-036, T-040, T-041 | M1 exit: deployable foundations, schema, contracts, harness, secrets, pipelines verified | M1 |
| W2 | M1 exit | T-006–T-018 | M2 exit: identity, permissions, catalog, advisory availability, pending booking proven | M2 |
| W3 | M2 exit plus `PLAN-D-02`, `PLAN-D-04`, Atlas transaction readiness | T-019, T-020, T-022, T-024, T-025, T-026, T-027, T-033 | M3 exit: atomic confirmation, exact notice, provider replay, email proven | M3 |
| W4 | M3 exit | T-021, T-023, T-030, T-031, T-032, T-034, T-037, T-038, T-039 | M4 exit: 65 ACs evidenced, security/absence/runbook complete | M4 |
| W5 | M4 exit plus initial Admin bootstrap and production config verification | T-035, T-042, T-043 | M5 exit: UAT, smoke rehearsal, production release with rollback available | M5 |

### 3.2 Critical spine

The critical spine is:

`T-001 → T-002 → T-004 → T-006 → T-008 → T-013 → T-014 → T-017 → T-019 → T-020 → T-023 → T-032 → {T-035 | T-042} → T-043`

Consequences:

1. Delays to `T-019` (atomic transaction), `T-023` (outcome UI) or `T-032` (65-AC suite) delay release directly.
2. Both `T-035` (UAT) and `T-042` (smoke rehearsal) must complete before `T-043`; one cannot substitute for the other.
3. Frontend and enablement work can overlap, but it does not shorten the shared critical spine unless it removes waiting that sits on it.

---

## 4. Timeline scenarios

Each scenario states team-size and availability assumptions. None supplies a calendar value.

### Scenario S1 — Single engineer, no external gate delay

| Assumption | Value |
|---|---|
| Team size | 1 engineer |
| Availability | 100% of the chosen planning unit by definition |
| Throughput | `r` points per planning unit, measured later |
| Coordination overhead | 0 |
| External gate wait | `G = 0` for this scenario only |
| Task parallelism | None; tasks run in dependency order |

**Interpretation:**

- Dependency lower bound: `63 / r`
- Total work: `156 / r`
- Useful when establishing a baseline path before adding parallel workers.

**Risk:** A single critical-chain interruption directly delays M5.

---

### Scenario S2 — Two engineers, disjoint backend/frontend lanes

| Assumption | Value |
|---|---|
| Team size | 2 engineers with equal measured throughput `r` |
| Availability | 100% each |
| Coordination overhead | `o2`, unknown until measured |
| External gate wait | `G`, tracked separately |
| Lane split | Engineer A owns critical backend spine; Engineer B owns frontend and early enablement where permitted by `DEPENDENCY_MAP.md` |

**Interpretation:**

- Effective capacity: `2 × r × (1 - o2)`
- Critical lower bound remains `63 / r` for Engineer A because `T-019` and its successors are not safely splittable.
- Total-work lower bound becomes `156 / (2 × r × (1 - o2))`.
- Expected elapsed sequence is `max(63 / r, 156 / (2 × r × (1 - o2))) + G`.

**Benefit:** Frontend screens, test harness and deployment work can progress while backend correctness work continues.

**Constraint:** No second engineer may create an alternative capacity write path or bypass the permission guard to "go faster".

---

### Scenario S3 — Three specialist lanes with QA overlap

| Assumption | Value |
|---|---|
| Team size | 3 engineers: backend-critical, frontend, QA/enablement |
| Availability | `a`, common availability fraction, unknown |
| Throughput | `r` points per engineer per planning unit, measured later |
| Coordination overhead | `o3`, unknown |
| External gate wait | `G`, tracked separately |
| QA overlap | T-028/T-029 start in W1; T-030/T-033/T-034 start as their predecessors land; T-032 completes after feature tasks |

**Interpretation:**

- Effective capacity: `3 × r × a × (1 - o3)`
- Critical lower bound remains `63 / (r × a)` for the backend-critical engineer unless the critical task owner changes.
- Total-work lower bound: `156 / (3 × r × a × (1 - o3))`.
- Expected elapsed sequence: `max(63 / (r × a), 156 / (3 × r × a × (1 - o3))) + G`.

**Benefit:** AC coverage is built incrementally instead of queueing all 65 checks after feature completion.

**Constraint:** QA may prepare tests early but may not mark an AC passed until its implementation task meets its DoD.

---

### Scenario S4 — External gate dominates

| Assumption | Value |
|---|---|
| Team size | `n` engineers, availability `a` |
| Throughput/capacity | Any of S1–S3 |
| External gate wait | `G > 0` and dominates capacity effects |

**Gates that can dominate:**

- `PLAN-D-01` dated-service semantics;
- `PLAN-D-02` booking reference approach;
- `PLAN-D-03` initial Admin bootstrap approval/execution;
- `PLAN-D-04` SSLCommerz sandbox credentials and exact hash fields;
- `PLAN-D-05` email provider/sender domain;
- `PLAN-D-06` test strategy owner;
- `PLAN-D-07` capacity measurement;
- `PLAN-D-08` deferred NFR targets if additional exit criteria are approved;
- Atlas transaction-capable environment availability;
- product owner UAT availability.

**Interpretation:**

- Adding engineers does not reduce `G`.
- Gate aging should be tracked as a first-class risk metric.
- Work that does not depend on a blocked gate should continue in parallel lanes.

---

## 5. Parallel work inventory

| Lane | Tasks | Earliest entry | Can overlap with | Cannot bypass |
|---|---|---|---|---|
| Backend critical spine | T-004 → T-006 → T-008 → T-013 → T-014 → T-017 → T-019 → T-020 → T-023 → T-032 → T-035/T-042 → T-043 | After M0/M1 foundations | Frontend, QA, ops | Decision gates, transaction correctness, provider verification |
| Public frontend | T-015, T-022 | After T-003 and T-013 contract/mocks | Backend API completion | Real API acceptance, exact refund constant |
| Staff frontend | T-016 | After T-009/T-012/T-015 | Backend hardening, QA | Permission guard, staff API behavior |
| Payments | T-024 → T-025 → T-026 | After T-017 and T-019/T-005 as required | Email, frontend, QA | Hash verification, sandbox gate, no-duplicate invariant |
| Email | T-027 | After T-019 plus T-006/T-005 | Payments, frontend | Post-commit-only invocation, provider selection gate |
| Test enablement | T-028 → T-029 → T-030/T-031/T-033/T-034 | After T-001/T-002/T-004 | Feature implementation | AC implementation status, test strategy approval |
| Operations/deployment | T-036, T-040, T-041 | After T-001–T-004 | Backend/frontend | Secret hygiene, CI gates, smoke rehearsal |
| Documentation/process | T-010, T-038 | After T-006 and T-020 | Verification | No public bootstrap endpoint, no in-app refund workflow |

---

## 6. Risks and bottlenecks

| ID | Risk / bottleneck | Impact | Trigger to watch | Mitigation |
|---|---|---|---|---|
| R-01 | `T-019` transaction complexity underestimated | Directly delays M5; correctness failure possible | Transaction tests failing, write conflicts unresolved | Treat as XL critical task; isolate in one service; require `T-033` evidence before M4 |
| R-02 | `PLAN-D-01` train vs dated-service ambiguity | Schema/search rework | Product cannot define what a departure date matches | Resolve at M0; keep conservative stance until approved |
| R-03 | `PLAN-D-02` reference format unresolved | Index and confirmation rework | No decision before T-018/T-019 | Use opaque server-generated reference until resolved; lock before M3 |
| R-04 | SSLCommerz sandbox/hash gate late | M3 payment evidence blocked | Credentials or field spec unavailable | Build simulator and adapter behind interface; escalate gate aging |
| R-05 | Missing `TEST_STRATEGY.md` | 65 ACs lack approved coverage policy | T-028 owner not assigned | Assign owner at M0; write before suite execution |
| R-06 | All E2E work deferred to end | T-032 becomes a queue and blocks UAT/smoke | AC coverage low while feature work "done" | Add tests incrementally through T-029/T-030/T-031/T-033/T-034 |
| R-07 | Frontend/backend contract drift | Late integration defects | OpenAPI/Zod drift test fails | T-003 contract package and T-031 drift checks in CI |
| R-08 | Initial Admin bootstrap unresolved | Release blocked | No approved operator at M5 | Complete T-010 and execute controlled bootstrap before release |
| R-09 | Capability creep from deferred items | Baseline violation, rework, AC mismatch | New route/field/status for hold/refund/cancel/seat/capacity edit | T-037 absence verification; reject unless new approved baseline |
| R-10 | Email provider choice/failure handling | T-027 delayed or scope creep | Provider/sender unresolved; retry requested | Adapter behind interface; log failures only; no retry/outbox in MVP |
| R-11 | CORS/cookie/rewrite misconfiguration | Auth/callback integration failures | Session not preserved across client/server boundary | T-040 decision record and smoke tests |
| R-12 | Capacity not measured | No valid dates or sprints | Stakeholder asks for deadline | Use dependency waves and formulas; ask for `r`, `n`, `a`, `o`, `G` |
| R-13 | Parallel workers create alternate capacity paths | Oversell risk | Any code outside T-019 increments `confirmedCount` | Code review + T-030/T-033 assertions |
| R-14 | Provider duplicate notifications | Duplicate email/confirmation | Replay tests skipped | T-025/T-026/T-033 mandatory gates |

---

## 7. Gate register

| Gate | Blocks | Earliest useful point | Owner (proposed) | Evidence of clearance |
|---|---|---|---|---|
| Decision ownership (`PLAN-D-01`–`PLAN-D-12`) | W1 onward | W0 | Product + engineering lead | Decision log entry |
| Dated-service semantics (`PLAN-D-01`) | T-004/T-011/T-013 | Before schema freeze | Product + architecture | Approved model note |
| Booking reference approach (`PLAN-D-02`) | T-018/T-019 | Before M3 | Product + backend | Decision log entry |
| Admin bootstrap (`PLAN-D-03`) | T-010/M5 | Before M2 runbook completion | Product + operations | Signed runbook/execution record |
| SSLCommerz credentials/hash fields (`PLAN-D-04`) | T-024/T-025/T-026 | Before W3 | Backend + operations | Sandbox config record |
| Email provider/sender (`PLAN-D-05`) | T-027 | Before W3 integration | Product + backend | Provider config record |
| Test strategy owner (`PLAN-D-06`) | T-028/T-029 | W0 | QA/engineering lead | Reviewed `TEST_STRATEGY.md` |
| Capacity measurement (`PLAN-D-07`) | Any date/sprint conversion | Before timeline commitment | Engineering lead | Measured `r`, `n`, `a`, `o` |
| Deferred NFR targets (`PLAN-D-08`) | Extra exit criteria beyond 65 ACs | Before adding criteria | Product + operations | Approved NFR addendum |
| Field/format rules (`PLAN-D-09`) | T-007/T-013/T-015 | Before UI freeze | Product | Field/format decision note |
| Atlas transaction-capable environment | T-004/T-019/T-033 | W1 | Platform/backend | Cluster verification report |
| Product owner UAT availability | T-035/M5 | Before W5 | Product owner | Scheduled acceptance record |

---

## 8. Sprint guidance

**No sprints are proposed.** Sprint planning requires a known cadence and capacity; both are absent (`PLAN-D-07`).

When capacity becomes known:

1. Do not re-estimate tasks from scratch; use the 156 relative points and 63-point critical path.
2. Compute `C_eff` and the formulas in section 2.
3. Select a cadence only after the team confirms meeting/availability overhead.
4. Fill sprints by milestone gates first, never by "finishing the date" first.
5. Keep `T-019`, `T-025`, `T-032` and release gates visible on every sprint board.
6. If a sprint boundary falls inside a hard dependency chain, leave the task open rather than splitting it into a misleading partial task.

---

## 9. Progress measures without dates

Track these instead of invented dates:

| Measure | Source | Healthy signal |
|---|---|---|
| Milestone exit conditions met | `MILESTONES.md` | Exit evidence attached before next wave starts |
| AC coverage | `T-032` report | Grows incrementally; reaches 65/65 at M4 |
| Critical task status | `DEPENDENCY_MAP.md` | T-019, T-023, T-032, T-035/T-042 not blocked |
| Gate aging | Section 7 register | No `PLAN-D` gate open past its "needed before" point |
| Oversell evidence | `T-033` | Final confirmed count never above 100 under contention |
| Duplicate-notification evidence | `T-026`, `T-033` | One terminal outcome per provider transaction |
| Permission matrix result | `T-031`, `T-034` | All actor/capability cells match approved matrix |
| Absence verification | `T-037` | No excluded route, field, status or collection |
| Defect disposition | `T-035` | No unresolved P0/P1 at release |

---

## 10. Explicit assumptions

| ID | Assumption | Effect if false |
|---|---|---|
| TIMELINE-A-01 | Approved v2 baseline remains authoritative; deferred behaviors stay out | Replan requirements before changing tasks |
| TIMELINE-A-02 | Relative points are comparable across task types | Re-calibrate estimates before using formulas |
| TIMELINE-A-03 | Frontend can work from shared contracts/mocks before backend completion | Frontend tasks move after APIs; parallelism benefit reduces |
| TIMELINE-A-04 | Critical transaction tasks cannot be safely split across engineers | Additional staff may not shorten the critical spine |
| TIMELINE-A-05 | External gates are tracked separately from effort | Gate wait will be misreported as implementation delay |
| TIMELINE-A-06 | No sprint cadence or deadline has been approved | Any date-based plan would be invented and must be rejected |

---

## 11. Relationship to other planning documents

- `EPICS.md` — functional grouping and scope.
- `TASK_BREAKDOWN.md` — task DoDs and traceability.
- `DEPENDENCY_MAP.md` — predecessor graph, slack and gates.
- `MILESTONES.md` — measurable completion conditions and MVP release gate.
