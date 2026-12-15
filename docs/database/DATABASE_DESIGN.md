# Database Design — Railway Ticket Booking System

**Version:** Database Design v1.0  
**Status:** Design baseline derived from the approved v2 documents  
**Sources:** `docs/requirements/SRS.md` v2.0, `docs/domain/DOMAIN_MODEL.md` v2.0, `docs/domain/BUSINESS_RULES.md` v2.0, `docs/architecture/SYSTEM_ARCHITECTURE.md` v2.0, `docs/architecture/ADR/` (accepted)  
**Scope note:** This document defines MongoDB data modeling only. It does not contain application code, REST/GraphQL APIs, SQL tables, UI components, or new product behavior. It does not introduce Redis or any other secondary datastore. No dependencies are installed by this document.

---

## 1. Purpose and reading order

This is the entry point for the database design set:

| Document | Responsibility |
|---|---|
| `DATABASE_DESIGN.md` | This document: unresolved decisions, collection map, modeling rationale, consistency and retention posture |
| `COLLECTION_SCHEMAS.md` | Exact document structures, field types, and relationship fields |
| `INDEX_STRATEGY.md` | Unique, compound, partial, and query indexes |
| `TRANSACTION_STRATEGY.md` | Atomic capacity confirmation, idempotency, transaction boundaries, failure handling |

Read section 2 before any of the others. Several product questions are still open; this design deliberately does **not** invent answers for them.

---

## 2. Unresolved modeling decisions — read first

The items below are unresolved in the approved product/domain/architecture baselines. Each row states the database impact and the conservative handling used in this design. The handling is a **temporary technical stance**, not a product decision. When an item is resolved, the affected fields, indexes, and transaction steps must be revisited.

### 2.1 Product and domain ambiguities with database impact

| ID | Source | Unresolved question | Database impact | Conservative MVP stance in this design | Revisit when resolved |
|---|---|---|---|---|---|
| AMB-004 / DAMB-001 | SRS, Domain Model | Is a `Train` a reusable schedule template or a specific dated service? | Decides whether capacity/confirmed count belongs to a train document or to a `(train, serviceDate)` occurrence, and whether search filters a date-bound field. | One `trains` document owns one fixed capacity and one confirmed count. No date field is stored on the train. The departure date is accepted as search input but its matching semantics remain deferred. | Add a service-date representation (likely a dated occurrence document or `serviceDate` field), a unique key for the occurrence, and per-occurrence capacity indexes. |
| AMB-012 / DAMB-008 | SRS, Domain Model | Station reference format and validation rules. | Decides whether origin/destination is a string code or a reference to a station collection. | `origin` and `destination` are plain strings. No station collection exists in MVP. | Introduce a `stations` collection or change field types if a structured reference is required. |
| AMB-012 | SRS | Exact total-paid calculation, rounding, and formatting. | Decides how amounts are computed and displayed, not the storage primitive. | Amounts are stored as integer BDT minor units (paisa) to avoid floating-point drift. The server computes the value; the database stores what the server decided. | Adjust computation/formatting rules; storage representation may remain integer minor units. |
| AMB-007 / DAMB-005 | SRS, Domain Model | Booking reference format, and what identifies a booking before confirmation. | Decides when a reference can exist, its uniqueness semantics (case, whitespace, collation), and which key a callback correlates to. | Pre-confirmation identity is the internal booking `_id`. `bookingReference` exists only on confirmed bookings and is unique via a partial index. Format is not defined here. | Define format, collation, and generation point; update the unique index definition (collation cannot be changed in place). |
| AMB-002 / DAMB-007 | SRS, Domain Model | SSLCommerz status-to-outcome mapping. | Decides the allowed values of the payment status field and whether failure/cancel/pending records are stored. | Only provider-reported success is recorded, with status `SUCCEEDED`. No other status value is defined in MVP. | Extend the status enum and add handling/indexes for additional outcomes. |
| AMB-003 | SRS | Confirmation email delivery failure behavior. | Decides whether delivery attempts/status or an outbox store is needed. | No email collection, outbox, or delivery-status field exists. A send failure is logged outside the database. | Add an outbox/attempt record and retry state if approved. |
| AMB-006 | SRS | Registration field validation. | Decides whether user documents need extra profile fields beyond Better Auth core. | Only Better Auth core user fields plus the server-owned `role` field are stored. | Add validated profile fields to `user.additionalFields` if approved. |
| AMB-008 / EX-011 | SRS | Product behavior for duplicate booking submissions and repeated confirmations. | Decides whether separate submissions for the same journey/user should be deduplicated. | Repeated callbacks for the **same provider transaction** are technically idempotent. Deduplication of **separate submissions** is not implemented and is not invented. | Add a product-defined deduplication key/rule before claiming duplicate-submission protection. |
| AMB-009 | SRS, Architecture | Initial Admin provisioning. | Decides whether a bootstrap mechanism or collection is needed. | No bootstrap collection. The first Admin must be provisioned by a controlled operational action before launch. | Define an audited bootstrap procedure if product approves one. |
| AMB-011 | SRS | Retention, audit, performance, uptime, and other NFR targets. | Decides TTL indexes, audit collections, and archival rules. | No TTL indexes and no audit collection in MVP. Timestamps are retained on documents; operational events go to logs. | Define a retention schedule, then add TTL indexes and/or an append-only audit collection. |
| AMB-013 / DAMB-009 | SRS, Domain Model | Internal tracking of paid-but-unconfirmed cases for manual refund. | Decides whether a refund record or admin exception view exists. | A booking may reach `PAID_UNCONFIRMED` with a provider transaction reference, but there is **no refunds collection, refund state machine, or admin refund view**. The refund itself is manual and outside the application. | Add a refund/exception collection and workflow if approved. |
| DCON-001–DCON-005 | Domain Model | Route topology, intermediate stops, journey segments, coaches, and seat identity. | Decides whether additional collections and per-seat inventory are needed. | No collections exist for these concepts. Capacity is count-based only. | Add topology and seat inventories as separate future work; do not overload the MVP counters. |

### 2.2 Database choices this document does make

These are technical choices, not resolutions of the product questions above:

| ID | Choice | Reason |
|---|---|---|
| DB-001 | Use MongoDB Atlas replica set or sharded cluster with multi-document transactions. | Approved architecture; required for atomic confirmation. |
| DB-002 | Keep Better Auth default collection names (`user`, `session`, `account`, `verification`). | Avoid adapter mapping surprises; roles remain an additional field. |
| DB-003 | Maintain exactly three application collections: `trains`, `bookings`, `payments`. `payments` is an idempotency/technical record, **not** a resolution of the domain `Payment` identity question. | Smallest structure that supports correctness. |
| DB-004 | Store capacity as an immutable `capacity: 100` plus a mutable `confirmedCount` on each train document. | Makes oversell prevention a single-document atomic operation. |
| DB-005 | Store one named ticket per passenger name as an embedded array in the booking; no ticket identity collection. | Matches domain VO-010 and the 1..* aggregate relationship. |
| DB-006 | No availability cache, no search-result cache, no Redis. | Approved architecture; avoids stale availability. |
| DB-007 | No seat holds, no holds collection, no hold-expiry job. | Approved product decision. |
| DB-008 | Use partial unique indexes for fields that only exist in certain states (`bookingReference`). | Preserves uniqueness without inventing a value for unconfirmed bookings. |
| DB-009 | Use BSON ObjectId for application document ids; use string ids for Better Auth documents (adapter behavior). | Matches MongoDB and Better Auth conventions; reference types are documented explicitly. |
| DB-010 | No semantic change to any confirmed booking after commit. | Implements booking immutability (BINV-013, NFR-005). |

---

## 3. Design principles and invariant mapping

| Business invariant | Database mechanism |
|---|---|
| BINV-001 capacity fixed at 100 | `trains.capacity` stored as `100` and enforced by a collection validator; no update path changes it. |
| BINV-002 confirmed tickets ≤ 100 | Atomic conditional increment of `trains.confirmedCount` at payment success; no other write path increments it. |
| BINV-003 quantity within remaining seats | Server-side validation before checkout; advisory only. No database-level quota for pre-payment submissions. |
| BINV-005 one name per ticket | `tickets` array length must equal `quantity`; enforced in the application before confirmation. |
| BINV-006 advisory availability | Availability reads are derived from `confirmedCount`; confirmation never trusts a prior read. |
| BINV-008 / BINV-009 availability at payment success | Capacity decision occurs inside the payment-success transaction. |
| BINV-010 approved refund message | Booking becomes `PAID_UNCONFIRMED`; the message is rendered from an approved constant, not from database text. |
| BINV-012 booking reference | `bookingReference` present on every `CONFIRMED` booking and protected by a partial unique index. |
| BINV-013 immutability | No update path for confirmed bookings except no-op/idempotent checks. |
| BINV-014 / BINV-015 booking visibility | Queries are keyed by `userId` for passengers and unscoped for staff; authorization is server-enforced. |
| BINV-021 / BINV-022 email content and recipient | Confirmation email is derived from the committed booking and the registered `user.email`, after commit. |
| NFR-001 concurrency | Single-document atomic update plus transaction retry on write conflict. |
| EX-011 duplicate callbacks | Unique index on the provider transaction id and a status guard; repeated callbacks are no-ops. |

---

## 4. Collection overview

| Collection | Owner | Purpose | Cardinality / lifecycle |
|---|---|---|---|
| `user` | Better Auth adapter | Registered accounts and server-owned role | 1 per account |
| `session` | Better Auth adapter | Active login sessions | 0..* per user, expires |
| `account` | Better Auth adapter | Credential/account records for Better Auth | 1 credential account per user in MVP |
| `verification` | Better Auth adapter | Better Auth verification records | Used by adapter; no email verification flow in MVP |
| `trains` | Application | Bookable train, schedule/route fields, fare, fixed capacity, confirmed count | Created/updated by staff only |
| `bookings` | Application | Booking lifecycle, names, quantity, status, reference, paid amount | Created by passenger flow; immutable once confirmed |
| `payments` | Application | Technical idempotency and provider-success record | 1 per provider transaction |

**Collections intentionally absent in MVP:** `stations`, `tickets`, `seat_holds`, `seats`, `coaches`, `segments`, `refunds`, `email_outbox`, `audit_events`, `cache_entries`. Their absence is deliberate, not an oversight.

### 4.1 Collection relationship diagram

```mermaid
erDiagram
    user ||--o{ session : "Better Auth"
    user ||--o{ account : "Better Auth credential"
    user ||--o{ bookings : "owns (userId)"
    trains ||--o{ bookings : "selected by (trainId)"
    bookings ||--o| payments : "correlated by (bookingId)"

    user {
        string _id PK "Better Auth string id"
        string email UK
        string role "PASSENGER | OPERATOR | ADMIN"
    }
    session {
        string _id PK
        string token UK
        string userId FK
    }
    account {
        string _id PK
        string userId FK
        string providerId "credential"
    }
    trains {
        objectId _id PK
        string origin
        string destination
        int capacity "fixed 100"
        int confirmedCount "mutable"
    }
    bookings {
        objectId _id PK
        string userId FK
        objectId trainId FK
        string status
        string providerTransactionId UK "callback correlation"
        string bookingReference UK "confirmed only"
        array tickets
    }
    payments {
        objectId _id PK
        objectId bookingId FK
        string providerTransactionId UK "also idempotency key"
        string status "SUCCEEDED"
    }
```

---

## 5. Embedding vs referencing

| Data | Decision | Rationale |
|---|---|---|
| Route fields (`origin`, `destination`) | Embedded scalar strings in `trains`. | MVP route is an origin/destination pair only (VO-003); no topology exists. |
| Schedule (`departureTime`, `arrivalTime`, timezone context) | Embedded subdocument in `trains`. | Always read with the train; no independent lifecycle. |
| Fare (`Money`) | Embedded value in `trains` and copied into the booking/payment record where needed. | Fixed per train; avoids a join on history/email paths. |
| Seat inventory | Two scalar fields on `trains` (`capacity`, `confirmedCount`). | Count-based only; no seat documents. |
| Tickets / passenger names | Embedded array in `bookings`. | 1..* within one aggregate; always read with the booking; no independent identity in MVP. |
| Booking reference | Embedded scalar on `bookings`, present only when confirmed. | One per confirmed booking; protected by a partial unique index. |
| Refund notice | Embedded marker on `bookings` (`code` plus timestamp), not the message text. | Keeps approved copy in one place; records that the notice path was reached. |
| Account ↔ booking | Referenced by `bookings.userId`. | Bookings grow independently and are queried per user and by staff. |
| Train ↔ booking | Referenced by `bookings.trainId`. | Train fields are managed separately; bookings must not inherit later fare/schedule edits. |
| Callback ↔ booking | `bookings.providerTransactionId`, generated at submission and unique. | Correlation key only; it is not a payment record and does not imply success. |
| Booking ↔ payment | Referenced by `payments.bookingId`. | Payment record is created only on success and is the idempotency anchor; no bidirectional write is required. |
| Better Auth entities | Referenced by adapter-managed id fields (`userId`, `accountId`). | Adapter owns these structures and their integrity. |

**Fare/schedule snapshot rule:** the booking stores the amount actually paid (`totalPaidMinor`) and the train details needed for email/history. Later staff edits to a train must not rewrite a confirmed booking. Exact display formatting remains deferred under AMB-012.

---

## 6. Seat inventory model

| Aspect | Design |
|---|---|
| Source of truth | `trains.confirmedCount` — number of tickets in confirmed bookings for that train. |
| Capacity | `trains.capacity`, fixed at `100`; immutable. |
| Remaining seats | Derived: `capacity - confirmedCount`. Not stored as a separate counter, so it cannot drift. |
| Pre-payment display | Computed from the same counter; advisory only. No hold, no decrement at submission. |
| Confirmation write | One atomic conditional update on the train document: increment `confirmedCount` by `quantity` only if the resulting count is `<= capacity`. |
| Concurrency | Competing confirmations on the same train serialize on that document; transactions that hit write conflicts are retried. |
| Failure path | If the guard fails, `confirmedCount` is unchanged and the booking moves to `PAID_UNCONFIRMED`. |
| No hold count | There is no field for held/reserved seats. Do not add one implicitly. |

This model is count-based. It does not model coaches, classes, seat numbers, or per-seat status (DCON-004, DCON-005).

---

## 7. Journey segments, stops, and future topology

The MVP has no stops, segments, coaches, or seat identity. The design therefore contains no collections or fields for them.

If a future version adopts them, the extension points are:

| Future concept | Likely extension | Constraint |
|---|---|---|
| Dated service / service date | A dated occurrence identity, with capacity tracked per occurrence | Requires resolving DAMB-001 first; do not add a date to the current train document as a shortcut. |
| Ordered stops | A separate ordered collection or embedded ordered array under a future route aggregate | Requires resolving DCON-002; not a field on `trains`. |
| Journey segments | Referenced segments keyed by stop pair | Requires stops to exist first. |
| Coaches and seats | Separate seat inventory keyed by coach/seat identity | Must not replace the MVP count-based counter without a migration decision. |

No schema for these concepts is defined here because defining one would invent product behavior.

---

## 8. Consistency and concurrency posture

| Concern | Posture |
|---|---|
| Authoritative state | `trains.confirmedCount` and booking status are authoritative only after the payment-success transaction commits. |
| Advisory reads | Search and checkout availability are derived reads; they may be stale by design. |
| Write conflicts | Expected under contention; handled by retrying the whole transaction, not by partially replaying steps. |
| Idempotency | One payment record per provider transaction; duplicate callbacks produce no state change and no duplicate email. |
| External side effects | Email sending and UI responses occur after commit; they are never inside a retried transaction/hook. |
| Read-your-write | Booking history reads committed bookings by `userId`; no cache layer sits between the API and MongoDB. |
| Booking immutability | No application path updates a `CONFIRMED` booking. |
| Role changes | Role lives in the Better Auth `user` document and is read server-side on each authorization decision. |

See `TRANSACTION_STRATEGY.md` for the exact transaction boundaries and failure matrix.

---

## 9. Retention, audit, and operational data

| Area | MVP decision |
|---|---|
| Timestamps | Application documents carry `createdAt` and `updatedAt`; status changes carry their own timestamps where meaningful. |
| TTL indexes | None. No automatic deletion of bookings, sessions, or payment records by this design. |
| Audit collection | None. Retention and audit requirements are deferred under AMB-011. |
| Operational logs | Structured logs (Vercel Logs; Sentry optional) record callbacks, availability decisions, confirmations, and access denials without sensitive data, per architecture section 11. |
| Refund tracking | None in the database. Paid-but-unconfirmed bookings are identifiable by their status and provider transaction reference, but no refund workflow or exception view exists. |
| PII minimization | Do not store card data, provider secrets, or raw callback payloads. Store only selected provider fields needed for correlation. |

---

## 10. Better Auth compatibility

| Requirement | Database implication |
|---|---|
| Default collection names | Keep `user`, `session`, `account`, `verification` unchanged. |
| Logical `id` maps to MongoDB `_id` as a string | Application references to users (`bookings.userId`) must be strings. |
| Core fields | Do not alter required core fields; let the adapter own them. |
| Role | Add `user.additionalFields.role` with `input: false` so clients cannot supply it. Server-owned only. |
| No email verification in MVP | `emailVerified` remains `false`; verification records may still exist as adapter internals. |
| Credential accounts | `providerId: "credential"`, `accountId` equals the user id, hashed password in the account record. |
| Transactions | Provide a `MongoClient client` so the adapter uses transactions on the replica set. |
| Indexes | The adapter builds indexes asynchronously; grant `createIndex` or pre-create equivalent indexes. See `INDEX_STRATEGY.md`. |
| Hook side effects | Write-conflict retries can rerun `before` hooks; do not send email or call external services from hooks. |
| Initial Admin | No collection or flow; operational bootstrap required (AMB-009). |

---

## 11. Deferred items index

Every out-of-scope concept is tracked here so it is not accidentally implemented:

| Deferred item | Database status |
|---|---|
| 10-minute seat hold / hold expiry | No collection, no field, no TTL job. |
| Automatic refund | No refund collection or refund state. |
| In-app refund tracking / admin exception view | No collection or view data. |
| Cancellation, refund workflow, waitlist | No status values, no collections. |
| Seat class, seat number, coach, seat identity | No fields or collections. |
| Intermediate stops, journey segments, full route topology | No fields or collections. |
| SSLCommerz failure/cancel/pending/unknown statuses | No status values defined. |
| Confirmation email retry/outbox | No collection or attempt fields. |
| Search-validation edge cases | No schema impact until resolved. |
| Retention/audit targets | No TTL or audit collection. |

---

## 12. Design status

This design is internally consistent with the approved v2 baselines and introduces no new product behavior. It is ready to be detailed by `COLLECTION_SCHEMAS.md`, `INDEX_STRATEGY.md`, and `TRANSACTION_STRATEGY.md`, subject to the unresolved items in section 2.
