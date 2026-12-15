# Index Strategy — Railway Ticket Booking System

**Version:** Index Strategy v1.0  
**Status:** Design baseline derived from `DATABASE_DESIGN.md` v1.0 and `COLLECTION_SCHEMAS.md` v1.0  
**Sources:** Approved architecture section 7.2, ADR-0004, ADR-0005, Better Auth MongoDB adapter documentation  
**Scope note:** Index definitions and rationale only. No application code, no SQL, no Redis. Indexes whose meaning depends on an unresolved product question are explicitly deferred.

---

## 1. Principles

| ID | Principle |
|---|---|
| IDX-P-001 | Uniqueness is enforced by MongoDB indexes, not by application checks alone. |
| IDX-P-002 | Optional unique fields use partial indexes so absent values do not collide. |
| IDX-P-003 | Indexes serve actual query or invariant paths; speculative indexes are avoided. |
| IDX-P-004 | Capacity confirmation is a single-document `_id` update, so no index on `confirmedCount` is needed. |
| IDX-P-005 | No TTL indexes in MVP because retention rules are deferred (AMB-011). |
| IDX-P-006 | Default binary collation is used. Any future case-insensitive uniqueness decision requires an explicit index rebuild (collation cannot be changed in place). |
| IDX-P-007 | Better Auth owns its indexes; application code must not drop or mutate them. |

---

## 2. Better Auth adapter-managed indexes

The adapter builds indexes asynchronously when the auth instance initializes. Requests do not wait for the build. Uniqueness is enforced only after the build finishes.

| Collection | Index (logical fields) | Type | Purpose |
|---|---|---|---|
| `user` | `{ email: 1 }` | Unique | Prevents two accounts with the same email. |
| `session` | `{ token: 1 }` | Unique | Session token uniqueness. |
| `session` | `{ userId: 1 }` | Non-unique | Session lookup by user; cascade behavior. |
| `account` | `{ userId: 1 }` | Non-unique | Account lookup by user. |
| `verification` | `{ identifier: 1 }` | Non-unique | Verification record lookup. |

Notes:

- The adapter maps the logical `id` field to MongoDB `_id`, so an index on `id` is an index on `_id` (already unique by default).
- Typical index names follow SQL migration conventions, for example `user_email_uidx` and `session_userId_idx`. The adapter accepts equivalent indexes under other names.
- Optional unique fields get partial indexes; there are no application-defined optional unique fields on auth collections in this design.
- Plugin-defined table indexes, if any are added later, are created before the first write to that collection.
- Grant the database user the `createIndex` action, **or** pre-create equivalent indexes yourself. If the adapter cannot create an index, it logs the index name and reason and continues serving requests without enforcing it.
- Existing duplicate values block a unique build. Deduplicate data, then restart the application to retry the build.
- Verify the effective index list against the installed Better Auth version; field-level index flags can change between versions.

---

## 3. Application indexes

### 3.1 `trains`

| Index specification | Type | Serves | Notes |
|---|---|---|---|
| `{ _id: 1 }` | Unique (default) | All train lookups and the atomic capacity update | Built automatically by MongoDB. |
| `{ origin: 1, destination: 1, departureTime: 1 }` | Non-unique compound | Public train search (FR-005, FR-006) and time-ordered display | Supports equality on origin+destination and ordered/scanned departure time. When DAMB-001 is resolved and a service date is introduced, this should become `{ origin: 1, destination: 1, serviceDate: 1, departureTime: 1 }`. |

Rationale for not indexing other train fields: `capacity` and `confirmedCount` are accessed only through `_id`; `name`, `number`, `fare`, and timestamps are not query predicates in MVP.

### 3.2 `bookings`

| Index specification | Type | Serves | Notes |
|---|---|---|---|
| `{ _id: 1 }` | Unique (default) | Internal booking lookup | Built automatically. |
| `{ providerTransactionId: 1 }` | **Unique** | Correlating a verified callback/IPN to its booking | Generated at submission; prevents ambiguous correlation. |
| `{ userId: 1, createdAt: -1 }` | Non-unique compound | Passenger's own booking history (FR-018, FR-019) | Enforces the query shape used for passenger-scoped reads. |
| `{ trainId: 1, status: 1 }` | Non-unique compound | Staff filtering by train and status; per-train booked-ticket inspection | Supports BINV-002 verification queries. |
| `{ status: 1, createdAt: -1 }` | Non-unique compound | Staff status-filtered booking lists | Optional supporting index for staff screens. |
| `{ createdAt: -1 }` | Non-unique | Staff default "all bookings" list (FR-023) | May be omitted if the staff screen always filters by status. |
| `{ bookingReference: 1 }` with `partialFilterExpression: { bookingReference: { $type: "string" } }` | **Partial unique** | BINV-012: every confirmed booking has a distinct reference | Only documents that actually carry a string reference participate, so `PENDING_PAYMENT` and `PAID_UNCONFIRMED` bookings may store `null` or omit the field. Format and collation are deferred under AMB-007. |

Rationale for not indexing other booking fields: `quantity`, `tickets`, and `totalPaid` are not query predicates; `userId` alone is covered by the compound history index.

### 3.3 `payments`

| Index specification | Type | Serves | Notes |
|---|---|---|---|
| `{ _id: 1 }` | Unique (default) | Internal record lookup | Built automatically. |
| `{ providerTransactionId: 1 }` | **Unique** | Idempotency guard for callbacks/IPNs (EX-011, architecture section 7.2) | This field is both the provider `tran_id` correlation key and the idempotency key. A duplicate callback fails this unique constraint and becomes a no-op. |
| `{ bookingId: 1 }` | Non-unique | Finding the payment record for a booking | Supports reconciliation reads; no bidirectional write required. |

Rationale for not indexing `status`: only `SUCCEEDED` exists in MVP, so a status index has no selectivity. Add one when AMB-002 is resolved.

---

## 4. Index definition summary

```text
user      : email (unique)                          [Better Auth]
session   : token (unique), userId                  [Better Auth]
account   : userId                                  [Better Auth]
verification : identifier                           [Better Auth]

trains    : _id (unique), (origin, destination, departureTime)
bookings  : _id (unique), providerTransactionId (unique),
            (userId, createdAt desc), (trainId, status),
            (status, createdAt desc), (createdAt desc),
            bookingReference (unique, partial: bookingReference is string)
payments  : _id (unique), providerTransactionId (unique), bookingId
```

---

## 5. Operational considerations

| Concern | Handling |
|---|---|
| Index build timing | Better Auth builds its indexes in the background; application indexes should be created deliberately during deployment, not lazily on first use. |
| Existing duplicates | A unique build fails while duplicates exist. Clean data before enabling `bookingReference` or `providerTransactionId` uniqueness on a populated collection. |
| `createIndex` permission | Required if the adapter is to build auth indexes. Pre-create equivalent indexes as the alternative. |
| Collation | Keep default binary collation. If AMB-007 later specifies case-insensitive references, drop and recreate the `bookingReference` index with the chosen collation. |
| Partial index predicate | `$type: "string"` ensures only real reference values are uniqueness-checked; `null` and absent values are ignored. |
| Write-conflict interaction | Unique index violations should be interpreted as idempotent no-ops for callbacks, not as generic errors. See `TRANSACTION_STRATEGY.md`. |
| Index monitoring | Track index build failures and duplicate-key rates in structured logs; do not silently ignore a failed unique build. |
| TTL | None. Scheduled cleanup is deferred under AMB-011. |

---

## 6. Deferred indexes

| Index | Depends on | Why it is not defined now |
|---|---|---|
| `{ origin: 1, destination: 1, serviceDate: 1, departureTime: 1 }` on `trains` | DAMB-001 / AMB-004 | No dated-service concept exists yet. |
| Unique `{ trainId: 1, serviceDate: 1 }` on a future dated-service collection | DAMB-001 | Would resolve template vs occurrence identity. |
| Indexes on stop order or segment endpoints | DCON-002, DCON-003 | Stops and segments are out of MVP. |
| Coach/seat identity indexes | DCON-004, DCON-005 | Seat identity is out of MVP. |
| Refund/exception indexes | AMB-013 | No in-app refund tracking exists. |
| Email outbox indexes | AMB-003 | No retry flow exists. |
| TTL index on sessions or logs | AMB-011 | Retention targets are undefined. |
| Status index on `payments` | AMB-002 | Only one status value exists in MVP. |
| Deduplication key index for separate submissions | AMB-008 | Product behavior is deferred; inventing a key would create a new rule. |

---

## 7. Verification checklist

1. Confirm the replica set/sharded cluster supports transactions and index builds.
2. Confirm the database user can create indexes, or pre-create the auth equivalents.
3. After startup, verify `user.email` and `session.token` are genuinely unique (build completed).
4. Verify `bookings.bookingReference` uniqueness applies only to documents with a string reference.
5. Verify `bookings.providerTransactionId` and `payments.providerTransactionId` uniqueness each reject a second document with the same value.
6. Confirm no TTL index exists on any application collection.
7. Confirm no index on `trains.confirmedCount` or any cached availability field.
8. Re-check this document when any item in section 2.1 of `DATABASE_DESIGN.md` is resolved.
