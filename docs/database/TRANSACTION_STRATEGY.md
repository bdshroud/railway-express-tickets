# Transaction Strategy — Railway Ticket Booking System

**Version:** Transaction Strategy v1.0  
**Status:** Design baseline derived from `DATABASE_DESIGN.md`, `COLLECTION_SCHEMAS.md`, and `INDEX_STRATEGY.md`  
**Sources:** Approved architecture sections 7, 8, 9; ADR-0004, ADR-0005, ADR-0006, ADR-0008; SRS EX-011, NFR-001  
**Scope note:** Transaction boundaries, atomicity, idempotency, and failure semantics only. No application code is provided. Illustrative BSON fragments describe database operations, not implementation. No new product behavior is invented for deferred items.

---

## 1. Correctness targets

| Target | Requirement |
|---|---|
| No overselling | Confirmed tickets for a train never exceed 100, including under concurrent successful payments (BINV-002, NFR-001). |
| Exactly-once effect | A provider transaction produces at most one confirmation or one paid-unconfirmed outcome, even with duplicate callbacks (EX-011). |
| Authoritative decision | Availability is evaluated at payment success, not at submission (BINV-006, BINV-008). |
| Atomic lifecycle | Payment record, capacity change, and booking status change commit together or not at all. |
| Side-effect safety | Email and UI responses are never replayed by a transaction retry. |
| Immutability | No update path changes a confirmed booking (BINV-013). |

---

## 2. Platform assumptions

| Assumption | Basis |
|---|---|
| MongoDB Atlas replica set or sharded cluster with multi-document ACID transactions. | ADR-0004, architecture AD-005. |
| Better Auth is initialized with a `MongoClient client` so its adapter uses transactions. | ADR-0005, adapter documentation. |
| Write conflicts are expected and are resolved by retrying the whole transaction with a bounded timeout. | Adapter behavior; architecture section 7.2. |
| Adapter retries can rerun `before` hooks; external side effects must live in `after` hooks or post-commit code. | Adapter documentation. |
| Recommended transaction options: snapshot read concern and majority write concern for the critical path. | Standard MongoDB practice for consistency-sensitive writes. |
| The unique indexes on `bookings.providerTransactionId` and `payments.providerTransactionId` exist and are built before traffic. | `INDEX_STRATEGY.md`. |

---

## 3. Transaction boundary map

| Operation | Explicit transaction? | Rationale |
|---|---|---|
| Passenger sign-up, login, session refresh | Better Auth adapter transaction | Adapter owns these writes. |
| Admin create user / change role | Better Auth adapter transaction | Server-only role mutation; no client authority. |
| Train create / update schedule or fare | No explicit multi-document transaction required | Single-document write; collection validator protects `capacity`. |
| Booking submission | No explicit multi-document transaction required | Single booking document; **no capacity change and no payment record** at this stage. |
| Payment success handling | **Yes — required** | Spans payment record, train counter, and booking status. |
| Confirmation email send | No — strictly after commit | External side effect; must not be retried by the transaction wrapper. |
| Refund notice response | No — after commit | Presentation outcome derived from committed booking status. |
| Passenger history / staff booking lists | No | Read-only queries. |
| Cancellation, refund, hold, seat assignment | Not applicable | Out of MVP; no writes exist. |

---

## 4. Booking submission (pre-payment)

Purpose: create the booking and the opaque transaction id used for checkout. Availability shown here is advisory only.

1. Authenticate and require the `PASSENGER` role (server-side).
2. Validate `quantity` is between 1 and displayed remaining seats, and that passenger-name count equals `quantity` (BINV-003, BINV-005).
3. Generate a unique opaque `providerTransactionId` (`tran_id`).
4. Insert one `bookings` document with `status: "PENDING_PAYMENT"`, the ticket names, the `trainId`, `userId`, and the `providerTransactionId`.
5. Do **not** decrement `confirmedCount`. Do **not** create a `payments` document. Do **not** assign a booking reference.
6. Start SSLCommerz hosted checkout using the `providerTransactionId`.

If the insert fails on the unique `providerTransactionId` index, log the collision and stop. Product handling of duplicate submissions is deferred under AMB-008, so no deduplication or merge rule is invented here.

---

## 5. Payment-success handling (critical path)

### 5.1 Sequence

```mermaid
sequenceDiagram
    participant SSL as SSLCommerz
    participant API as Server API
    participant TX as Transaction
    participant TR as trains
    participant BK as bookings
    participant PY as payments
    participant MAIL as Email Provider

    SSL-->>API: Callback / IPN (verify signature)
    API->>BK: Find booking by providerTransactionId
    alt Booking missing
        API-->>SSL: Log anomaly, no state change
    else Booking found
        API->>TX: Begin transaction
        TX->>PY: Insert payment record (unique key)
        alt Duplicate key
            TX-->>API: Abort as no-op
        else Accepted
            TX->>TR: Conditional increment if seats available
            alt Seats sufficient
                TX->>BK: Set CONFIRMED + booking reference
                TX-->>API: Commit
                API->>MAIL: Send confirmation email (after commit)
            else Seats insufficient
                TX->>BK: Set PAID_UNCONFIRMED + refund outcome
                TX-->>API: Commit
                API-->>SSL: Refund notice shown to passenger
            end
        end
    end
```

### 5.2 Ordered steps

1. **Verify the callback/IPN server-side.** An unverified callback produces no database write. Only provider-reported success has a defined effect; all other statuses remain deferred under AMB-002.
2. **Correlate the booking** with a unique lookup on `bookings.providerTransactionId`. If no booking exists, log and alert; do not create one from the callback.
3. **Begin the transaction** with snapshot read concern and majority write concern.
4. **Insert the payment record** into `payments` with the same `providerTransactionId`, status `SUCCEEDED`, the reported money, and timestamps. This insert is the idempotency lock:
   - Duplicate-key error ⇒ the transaction is aborted as a no-op. No booking change, no email, no second notice.
5. **Confirm the booking is still `PENDING_PAYMENT`** using a conditional filter. If it is already `CONFIRMED` or `PAID_UNCONFIRMED`, abort as a defensive no-op and log the anomaly.
6. **Attempt the atomic capacity decision** on the single `trains` document (see section 6). This is the only place `confirmedCount` increases.
7. **Update the booking** to one of two terminal states:
   - Sufficient capacity ⇒ `CONFIRMED`, `bookingReference`, `confirmedAt`, `paymentSucceededAt`, `totalPaid`.
   - Insufficient capacity ⇒ `PAID_UNCONFIRMED`, `paymentSucceededAt`, `totalPaid`, `refundNotice`. `confirmedCount` is unchanged and no reference is assigned.
8. **Commit.** If the transaction aborts for any reason, all three writes roll back together and a genuine retry can start cleanly.
9. **After commit only:** send the confirmation email for a newly confirmed booking, or render the exact refund message for a paid-unconfirmed booking. A duplicate callback performs neither.

The stored `refundNotice.shownAt` marks when the paid-unconfirmed outcome was committed. UI rendering is not separately tracked, and the approved message text is rendered from a constant rather than stored in the database.

### 5.3 Illustrative BSON shapes (not implementation)

Capacity guard and increment:

```json
{
  "filter": {
    "_id": { "$oid": "691f1c2a4f8e5b0012345678" },
    "$expr": {
      "$lte": [
        { "$add": ["$confirmedCount", 2] },
        "$capacity"
      ]
    }
  },
  "update": { "$inc": { "confirmedCount": 2 } },
  "outcome": "A missing match means insufficient seats; do not update the booking to CONFIRMED."
}
```

Booking terminal update (confirmed path):

```json
{
  "filter": {
    "_id": { "$oid": "691f1d10bf77a2001a4b0001" },
    "status": "PENDING_PAYMENT"
  },
  "update": {
    "$set": {
      "status": "CONFIRMED",
      "bookingReference": "REF-FORMAT-DEFERRED",
      "totalPaid": { "amountMinor": 170000, "currency": "BDT" },
      "paymentSucceededAt": { "$date": "2026-11-28T10:02:00Z" },
      "confirmedAt": { "$date": "2026-11-28T10:02:01Z" },
      "updatedAt": { "$date": "2026-11-28T10:02:01Z" }
    }
  }
}
```

---

## 6. Atomic capacity confirmation

| Rule | Detail |
|---|---|
| Single source of truth | `trains.confirmedCount`. Remaining seats is derived as `capacity - confirmedCount` and is never a separate counter. |
| Guard | The update modifies the train document only if `confirmedCount + quantity <= capacity`. The guard is part of the update filter, not a preceding read. |
| Atomicity | The increment is a single-document update inside the payment transaction; competing confirmations cannot both apply to stale values. |
| Serialization | Concurrent confirmations for the same train contend on the same document; MongoDB aborts one transaction on write conflict and the wrapper retries it entirely. |
| No advisory dependency | The decision never uses availability shown at submission or search time. |
| Failed guard | Leaves `confirmedCount` unchanged and drives the booking to `PAID_UNCONFIRMED`. |
| Capacity immutability | `capacity` is never written by any flow; the collection validator requires it to remain `100`. |
| No holds | There is no reservation step and no hold counter to expire. |

This is the only mechanism that increments `confirmedCount`. Staff train updates may change schedule fields and fare, but not capacity or confirmed count.

---

## 7. Duplicate prevention and idempotency

| Case | Mechanism | Result |
|---|---|---|
| Same callback delivered twice | Unique index on `payments.providerTransactionId` plus no-op handling of duplicate-key errors | One terminal booking state; one email at most. |
| Two callbacks delivered concurrently | One transaction wins the unique insert; the other aborts as a no-op | Exactly one capacity decision. |
| Callback retried after commit | Payment record already exists; duplicate insert fails | No second capacity increment, no second email. |
| Callback for unknown `tran_id` | No booking match | No write; anomaly logged. |
| Unverified/tampered callback | Verification fails before the transaction | No write. |
| Booking already terminal | Conditional status filter fails | Defensive no-op; anomaly logged. |
| Duplicate booking submissions | Not deduplicated by this design | Product behavior deferred under AMB-008 / DRULE-009; see section 11 risk note. |

Idempotency is therefore scoped to a **provider transaction**, not to a passenger, train, or journey. Extending it to separate submissions would require a product rule that does not yet exist.

---

## 8. Concurrency and retry handling

| Concern | Handling |
|---|---|
| Write conflict on `trains` document | Retry the entire transaction with a bounded timeout; re-verify conditions from the start of the operation. |
| Write conflict on booking or payment document | Same retry policy; idempotency lock prevents double application. |
| Retry side effects | Email sending, notification calls, and UI responses are strictly post-commit; hooks do not perform them. |
| Retry exhaustion | Abort without partial writes; log the conflict and surface a failure for provider retry. No confirmed booking is left half-written. |
| Read consistency for availability | Reads are intentionally non-transactional and advisory; only the payment-success decision is authoritative. |
| Role checks under retry | Re-evaluate authorization from the current server-side session/user record on each request, not from cached client claims. |

---

## 9. Failure matrix

| Scenario | Database outcome | User / external outcome |
|---|---|---|
| Payment success, seats sufficient | Payment recorded, `confirmedCount` incremented, booking `CONFIRMED`, all in one commit | Confirmation email sent after commit; booking reference shown. |
| Payment success, seats insufficient | Payment recorded, `confirmedCount` unchanged, booking `PAID_UNCONFIRMED` | Exact message shown: `Ticket is not available anymore. Your money will be refunded in 48 hours.` Manual refund outside the application. |
| Capacity exactly reaches 100 | Last qualifying booking confirms; later successes find the guard failing | Later passengers see the refund notice. |
| Duplicate callback after commit | No new payment record; no booking change | No second email; callback acknowledged as no-op. |
| Concurrent duplicate callbacks | One commits; one aborts on unique key | One terminal outcome. |
| Write conflict during confirmation | Transaction aborted and retried as a whole | No partial state; eventual success or logged failure. |
| Commit result unknown | Payment record exists after commit; retry is a no-op | Booking is already final; no duplicate side effect. |
| Email provider fails after commit | Booking remains confirmed | Failure logged; no retry flow exists (AMB-003). |
| Booking not in `PENDING_PAYMENT` | Transaction aborted defensively | No-op; anomaly logged. |
| Unknown `tran_id` | No write | Anomaly logged; no booking created. |
| Unverified callback | No write | Rejected. |
| Staff attempts capacity change | Validator rejects | Change denied (EX-006). |
| Staff attempts manual booking edit | No update path exists | Capability unavailable (FR-028). |

---

## 10. Consistency model

| Area | Model |
|---|---|
| Availability reads | Derived from `trains.confirmedCount` with no cache; may be stale relative to in-flight callbacks by design. |
| Confirmation | Atomic and authoritative at payment success; final after commit. |
| Booking history | Passenger reads are scoped by `userId`; staff reads are unscoped. Both read committed documents only. |
| Email content | Derived from the committed booking and the registered `user.email`; must match the record (BINV-021, BINV-022). |
| Role authority | Read from the server-side `user.role` document on each authorization decision. |
| Immutability | Once `CONFIRMED`, no field is updated by any MVP flow. |
| Refund tracking | None. `PAID_UNCONFIRMED` is a booking outcome, not a refund workflow. |

---

## 11. Explicitly out of scope

No transaction, collection, or field is defined for the following:

- Seat holds, hold expiry, or reservation counters.
- Automatic refund, refund status, or refund records.
- In-app refund tracking or an admin exception view.
- Cancellation, refund workflow, waitlist.
- Seat classes, seat numbers, coaches, individual seats, or journey segments.
- SSLCommerz failure, cancel, pending, or unknown outcomes.
- Email retry/outbox.
- Duplicate-submission product deduplication (AMB-008). This is a known risk: two separate submissions with distinct transaction ids could both confirm if capacity allows. Resolving it requires a product decision and a corresponding unique/deduplication key, which this design does not invent.

---

## 12. Deferred transaction concerns

| Item | Impact when resolved |
|---|---|
| AMB-001 dated-service identity | Capacity counter moves to a dated occurrence; the guard and unique keys change accordingly. |
| AMB-002 provider status mapping | Additional payment-status transitions and possibly separate handling per outcome. |
| AMB-003 email failure behavior | Post-commit outbox or retry transaction may be required. |
| AMB-007 booking reference format | Reference generation and uniqueness/collation rules must be finalized. |
| AMB-008 duplicate submission behavior | A deduplication key and transaction rule must be added. |
| AMB-011 retention/audit | Archival or audit writes may need their own boundaries. |
| AMB-013 refund tracking | A refund record and its consistency boundary must be designed. |

---

## 13. Verification checklist

1. Under N concurrent successful callbacks for a train with fewer than N remaining seats, confirm the final `confirmedCount` is at most 100 and never exceeds capacity.
2. Deliver the same verified callback twice sequentially and concurrently; confirm one terminal booking state, one payment record, and at most one email request.
3. Force a write conflict on the train document; confirm a full retry produces exactly one increment and no duplicate side effects.
4. Exhaust remaining seats; confirm the next success produces `PAID_UNCONFIRMED` with no capacity change and no booking reference.
5. Send a callback with an unknown `tran_id`; confirm no document is created.
6. Attempt a capacity change; confirm the validator rejects it.
7. Confirm no flow writes `confirmedCount` outside the payment-success path.
8. Confirm emails are dispatched only after commit and never from a retried hook.
9. Re-check this strategy when any item in `DATABASE_DESIGN.md` section 2.1 is resolved.
