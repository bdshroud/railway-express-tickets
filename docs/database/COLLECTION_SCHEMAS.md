# Collection Schemas — Railway Ticket Booking System

**Version:** Collection Schemas v1.0  
**Status:** Design baseline derived from `DATABASE_DESIGN.md` v1.0  
**Sources:** `docs/database/DATABASE_DESIGN.md` v1.0, approved v2 product/domain/architecture documents  
**Scope note:** This document defines MongoDB document structures and field types only. JSON shown here is illustrative BSON shape, not application code. Unresolved product questions listed in `DATABASE_DESIGN.md` section 2 are not silently resolved; fields that depend on them are explicitly marked.

---

## 1. Conventions

| Convention | Meaning |
|---|---|
| `ObjectId` | BSON ObjectId generated for application collections. |
| `string` | BSON string. Better Auth ids are strings stored in `_id`. |
| `Date` | BSON UTC datetime. Times displayed to users are formatted in Bangladesh timezone (Asia/Dhaka). |
| `int` | BSON 32-bit integer (counts). |
| `long` | BSON 64-bit integer (money in BDT minor units / paisa). |
| `Money` | Embedded value `{ amountMinor: long, currency: "BDT" }`. Floating point is not used for money. |
| `optional` | Field may be absent or `null`; partial unique indexes handle optional uniqueness. |
| `enum` | Only the listed values are permitted; enforced by application and, where noted, collection validator. |

**Cross-collection id types:** `bookings.userId` and Better Auth reference fields are **strings**; `bookings.trainId` and `payments.bookingId` are **ObjectIds**. Do not compare across these types.

---

## 2. Better Auth collections (adapter-owned)

These four collections are owned by the Better Auth MongoDB adapter. Keep their default names and core fields unchanged. Do not add application validators to them.

### 2.1 `user`

| Field | BSON type | Required | Notes |
|---|---|---:|---|
| `_id` | string | Yes | Logical Better Auth `id`, mapped to `_id` by the adapter. |
| `name` | string | Yes | Core field. |
| `email` | string | Yes | Unique index. Registration validation is deferred (AMB-006). |
| `emailVerified` | boolean | Yes | Core field, default `false`. No email verification flow in MVP. |
| `image` | string \| null | No | Core field. |
| `createdAt` | Date | Yes | Core field. |
| `updatedAt` | Date | Yes | Core field. |
| `role` | string enum | Yes | `PASSENGER` \| `OPERATOR` \| `ADMIN`. Server-owned `additionalFields` with `input: false`, default `PASSENGER`. Clients cannot set or change it. Role changes occur only through a server-side Admin path. |

Illustrative document:

```json
{
  "_id": "usr_01J8ZQ3M4K",
  "name": "Ayesha Rahman",
  "email": "ayesha@example.com",
  "emailVerified": false,
  "image": null,
  "role": "PASSENGER",
  "createdAt": { "$date": "2026-11-28T09:00:00Z" },
  "updatedAt": { "$date": "2026-11-28T09:00:00Z" }
}
```

### 2.2 `session`

| Field | BSON type | Required | Notes |
|---|---|---:|---|
| `_id` | string | Yes | Logical Better Auth `id`. |
| `expiresAt` | Date | Yes | Core field. |
| `token` | string | Yes | Unique index. |
| `createdAt` | Date | Yes | Core field. |
| `updatedAt` | Date | Yes | Core field. |
| `ipAddress` | string \| null | No | Core field. |
| `userAgent` | string \| null | No | Core field. |
| `userId` | string | Yes | Reference to `user._id`; adapter-managed index. |

### 2.3 `account`

| Field | BSON type | Required | Notes |
|---|---|---:|---|
| `_id` | string | Yes | Logical Better Auth `id`. |
| `accountId` | string | Yes | For MVP credentials, equals the user id. |
| `providerId` | string | Yes | `"credential"` for email/password in MVP. |
| `userId` | string | Yes | Reference to `user._id`; adapter-managed index. |
| `password` | string \| null | No | Hashed by Better Auth. Never stored in plaintext. |
| `accessToken` | string \| null | No | Core field; unused for credentials. |
| `refreshToken` | string \| null | No | Core field; unused for credentials. |
| `idToken` | string \| null | No | Core field; unused for credentials. |
| `accessTokenExpiresAt` | Date \| null | No | Core field. |
| `refreshTokenExpiresAt` | Date \| null | No | Core field. |
| `scope` | string \| null | No | Core field. |
| `createdAt` | Date | Yes | Core field. |
| `updatedAt` | Date | Yes | Core field. |

No social providers are configured in MVP, so only `providerId: "credential"` records are expected.

### 2.4 `verification`

| Field | BSON type | Required | Notes |
|---|---|---:|---|
| `_id` | string | Yes | Logical Better Auth `id`. |
| `identifier` | string | Yes | Adapter-managed index. |
| `value` | string | Yes | Core field. |
| `expiresAt` | Date | Yes | Core field. |
| `createdAt` | Date | Yes | Core field. |
| `updatedAt` | Date | Yes | Core field. |

Email verification is not an MVP flow; this collection may remain empty. Its structure is documented because the adapter expects it.

---

## 3. Application collections

### 3.1 `trains`

Represents a bookable train with schedule/route fields, fixed fare, fixed capacity, and the authoritative confirmed-ticket counter.

| Field | BSON type | Required | Mutable? | Notes |
|---|---|---:|---|---|
| `_id` | ObjectId | Yes | No | Application identifier. |
| `name` | string | Yes | Yes | Train name; exact formatting deferred (AMB-012). |
| `number` | string | Yes | Yes | Train number; exact formatting deferred (AMB-012). |
| `origin` | string | Yes | Yes | Station reference as a plain string; format deferred (AMB-012). |
| `destination` | string | Yes | Yes | Station reference as a plain string; format deferred (AMB-012). |
| `departureTime` | string | Yes | Yes | Local time string such as `"08:30"` in Asia/Dhaka. No date is bound (DAMB-001). |
| `arrivalTime` | string | Yes | Yes | Local time string such as `"17:45"` in Asia/Dhaka. |
| `timezone` | string | Yes | No | Constant `"Asia/Dhaka"`. Makes the timezone context explicit in the record. |
| `fare` | Money | Yes | Yes | `{ amountMinor: long, currency: "BDT" }`. Fixed per train in MVP. |
| `capacity` | int | Yes | **No** | Always `100`. No role may change it (BINV-001, EX-006). |
| `confirmedCount` | int | Yes | Yes | Authoritative count of tickets in confirmed bookings. Range `0..100`. |
| `createdAt` | Date | Yes | No | Creation timestamp. |
| `updatedAt` | Date | Yes | Yes | Last staff edit timestamp. |

**Fields deliberately absent:** service date, intermediate stops, segments, coaches, seats, seat classes, seat numbers, hold count, remaining-seats counter. Adding any of these would resolve a deferred product question.

Illustrative document:

```json
{
  "_id": { "$oid": "691f1c2a4f8e5b0012345678" },
  "name": "Dhaka Express",
  "number": "EX-101",
  "origin": "Dhaka",
  "destination": "Chattogram",
  "departureTime": "08:30",
  "arrivalTime": "17:45",
  "timezone": "Asia/Dhaka",
  "fare": { "amountMinor": 85000, "currency": "BDT" },
  "capacity": 100,
  "confirmedCount": 37,
  "createdAt": { "$date": "2026-11-28T09:00:00Z" },
  "updatedAt": { "$date": "2026-11-28T09:00:00Z" }
}
```

**Recommended validator intent (illustrative, not code):** require the listed fields and types; require `capacity` to equal `100`; require `0 <= confirmedCount <= capacity`; require `currency` to be `"BDT"`; reject unknown status fields. Do not apply validators to Better Auth collections.

### 3.2 `bookings`

Represents the booking lifecycle from submission to confirmation or paid-but-unconfirmed outcome.

| Field | BSON type | Required | Notes |
|---|---|---:|---|
| `_id` | ObjectId | Yes | Pre-confirmation identity of the booking (DAMB-005 interim stance). |
| `userId` | string | Yes | Reference to `user._id`; string type. Owner of the booking. |
| `trainId` | ObjectId | Yes | Reference to `trains._id`. |
| `providerTransactionId` | string | Yes | Server-generated opaque `tran_id` sent to SSLCommerz. Unique. Correlates a verified callback to this booking. Generated at submission; it is not a payment record and does not imply success. |
| `status` | string enum | Yes | `PENDING_PAYMENT` \| `CONFIRMED` \| `PAID_UNCONFIRMED`. |
| `quantity` | int | Yes | `1..100`; must equal `tickets.length`. |
| `tickets` | array of subdocuments | Yes | One entry per ticket. Subdocument: `{ passengerName: string }`. No ticket number, seat, coach, or class. |
| `totalPaid` | Money \| null | No | Absolute payment fact. Set when payment success is recorded; present for both `CONFIRMED` and `PAID_UNCONFIRMED`. Exact calculation/formatting deferred (AMB-012). |
| `bookingReference` | string \| null | No | Present only when `status` is `CONFIRMED`. Format deferred (AMB-007). Unique via partial index. |
| `paymentSucceededAt` | Date \| null | No | Time provider-reported success was accepted. |
| `confirmedAt` | Date \| null | No | Time the booking became `CONFIRMED`. |
| `refundNotice` | subdocument \| null | No | `{ code: "REFUND_48H", shownAt: Date }`. The approved message text is **not** stored; it is rendered from the approved constant so copy cannot drift. |
| `createdAt` | Date | Yes | Submission timestamp. |
| `updatedAt` | Date | Yes | Last lifecycle change timestamp. |

**Fields deliberately absent:** cancellation status, refund record, hold expiry, seat assignment, ticket numbers, edit history. Confirmed bookings are immutable (BINV-013, NFR-005).

Illustrative confirmed document:

```json
{
  "_id": { "$oid": "691f1d10bf77a2001a4b0001" },
  "userId": "usr_01J8ZQ3M4K",
  "trainId": { "$oid": "691f1c2a4f8e5b0012345678" },
  "providerTransactionId": "txn_01J8ZR0P9Y",
  "status": "CONFIRMED",
  "quantity": 2,
  "tickets": [
    { "passengerName": "Ayesha Rahman" },
    { "passengerName": "Rahim Rahman" }
  ],
  "totalPaid": { "amountMinor": 170000, "currency": "BDT" },
  "bookingReference": "REF-DEFERRED-FORMAT",
  "paymentSucceededAt": { "$date": "2026-11-28T10:02:00Z" },
  "confirmedAt": { "$date": "2026-11-28T10:02:01Z" },
  "refundNotice": null,
  "createdAt": { "$date": "2026-11-28T10:00:00Z" },
  "updatedAt": { "$date": "2026-11-28T10:02:01Z" }
}
```

Illustrative paid-but-unconfirmed document:

```json
{
  "_id": { "$oid": "691f1d10bf77a2001a4b0002" },
  "userId": "usr_01J8ZQ3M4K",
  "trainId": { "$oid": "691f1c2a4f8e5b0012345678" },
  "providerTransactionId": "txn_01J8ZR0P9Z",
  "status": "PAID_UNCONFIRMED",
  "quantity": 2,
  "tickets": [
    { "passengerName": "Karim Ahmed" },
    { "passengerName": "Nusrat Ahmed" }
  ],
  "totalPaid": { "amountMinor": 170000, "currency": "BDT" },
  "bookingReference": null,
  "paymentSucceededAt": { "$date": "2026-11-28T10:05:00Z" },
  "confirmedAt": null,
  "refundNotice": {
    "code": "REFUND_48H",
    "shownAt": { "$date": "2026-11-28T10:05:02Z" }
  },
  "createdAt": { "$date": "2026-11-28T10:03:00Z" },
  "updatedAt": { "$date": "2026-11-28T10:05:02Z" }
}
```

**Recommended validator intent (illustrative):** require `status` to be one of the three listed values; require `quantity` between 1 and 100; require `tickets.length == quantity`; require `bookingReference` only when `status == "CONFIRMED"`; require `currency == "BDT"` when `totalPaid` exists. The `tickets.length` equality is best enforced in the application because MongoDB validators cannot reference sibling array length reliably.

### 3.3 `payments`

Technical idempotency and provider-success record. A document exists here only after provider-reported success is accepted; submission alone does not create one. This collection is **not** a resolution of the unresolved domain `Payment` identity question (AMB-002); it stores the provider transaction fact needed to make confirmation exactly-once.

| Field | BSON type | Required | Notes |
|---|---|---:|---|
| `_id` | ObjectId | Yes | Application identifier. |
| `bookingId` | ObjectId | Yes | Reference to `bookings._id`. |
| `provider` | string | Yes | Constant `"SSLCOMMERZ"`. |
| `providerTransactionId` | string | Yes | Server-generated opaque `tran_id` sent to SSLCommerz. Also the idempotency key. Unique index. |
| `providerValidationId` | string \| null | No | Provider's `val_id` where returned. Useful for manual reconciliation outside the app; it is **not** an in-app refund record (AMB-013). |
| `status` | string enum | Yes | `"SUCCEEDED"` is the only defined MVP value. |
| `amount` | Money | Yes | `{ amountMinor: long, currency: "BDT" }` as reported by the provider. |
| `receivedAt` | Date | Yes | Time the verified callback/IPN was accepted. |
| `createdAt` | Date | Yes | Record creation timestamp. |
| `updatedAt` | Date | Yes | Last change timestamp. |

**Fields deliberately absent:** raw callback body, card data, provider secrets, failure/cancel/pending statuses, refund status, retry counters. Duplicate callbacks are no-ops and are observed through logs, not stored counters.

Illustrative document:

```json
{
  "_id": { "$oid": "691f1d20aa11bb001a4b0009" },
  "bookingId": { "$oid": "691f1d10bf77a2001a4b0001" },
  "provider": "SSLCOMMERZ",
  "providerTransactionId": "txn_01J8ZR0P9Y",
  "providerValidationId": "VAL-9F3C2",
  "status": "SUCCEEDED",
  "amount": { "amountMinor": 170000, "currency": "BDT" },
  "receivedAt": { "$date": "2026-11-28T10:02:00Z" },
  "createdAt": { "$date": "2026-11-28T10:02:00Z" },
  "updatedAt": { "$date": "2026-11-28T10:02:00Z" }
}
```

**Recommended validator intent (illustrative):** require `status == "SUCCEEDED"` in MVP; require `provider == "SSLCOMMERZ"`; require `currency == "BDT"`; require `providerTransactionId` to be present and non-empty.

---

## 4. Relationship fields summary

| Relationship | Stored as | Ownership | Notes |
|---|---|---|---|
| `user` → `session` | `session.userId` (string) | Better Auth | Adapter-managed. |
| `user` → `account` | `account.userId` (string) | Better Auth | Adapter-managed. Credential `accountId` also equals user id. |
| `user` → `bookings` | `bookings.userId` (string) | Application | Passenger history query key; staff queries are unscoped. |
| `trains` → `bookings` | `bookings.trainId` (ObjectId) | Application | Booking stores its own fare snapshot via `totalPaid`. |
| `bookings` → `payments` | `payments.bookingId` (ObjectId) | Application | Single direction is sufficient; no back-reference on bookings. |
| Callback → `bookings` | `bookings.providerTransactionId` (string) | Application | Correlation key only. The payment record is created only when success is recorded. |

`providerTransactionId` on a booking is a correlation field, not a second copy of the payment relationship. No many-to-many relationships exist in MVP.

---

## 5. Fields that must not be added without resolving an ambiguity

| Tempting field | Why it is absent | Required resolution |
|---|---|---|
| `trains.serviceDate` | Would decide template vs dated service. | DAMB-001 / AMB-004 |
| `trains.stops` or `journeySegments` | Would introduce route topology. | DCON-001–DCON-003 |
| `trains.coaches`, `train.seats` | Would introduce seat identity. | DCON-004, DCON-005 |
| `bookings.seatHoldExpiresAt` | Would reintroduce holds. | Approved no-hold decision |
| `bookings.refundStatus`, `payments.refundId` | Would introduce refund workflow/tracking. | AMB-013, approved manual-refund decision |
| `bookings.cancelledAt` | Would introduce cancellation. | FR-026 |
| `payments.status: "FAILED" / "CANCELLED"` | Would map provider statuses not defined in MVP. | AMB-002 |
| `emailOutbox` collection | Would define email retry behavior. | AMB-003 |

---

## 6. Schema evolution notes

- Adding an optional field is safe; adding a required field to existing documents requires a backfill plan that is not defined here.
- Changing the meaning of `bookingReference` (format, case, or collation) requires an index rebuild; see `INDEX_STRATEGY.md`.
- If DAMB-001 is resolved toward dated services, do not add a date to the existing `trains` documents as a shortcut. Introduce a dated-service representation and migrate capacity counts deliberately.
- Collection validators, if adopted, should be introduced after data is clean; the adapter's own collections must remain untouched.
