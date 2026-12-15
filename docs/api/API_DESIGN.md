# REST API Design — Railway Ticket Booking System

**Version:** API Design v1.0  
**Status:** Design baseline derived from the approved v2 documents  
**Sources:** `docs/architecture/SYSTEM_ARCHITECTURE.md` v2.0, `docs/requirements/SRS.md` v2.0, `docs/domain/DOMAIN_MODEL.md` v2.0, `docs/domain/BUSINESS_RULES.md` v2.0, `docs/database/*.md` v1.0, `docs/design/USER_FLOWS.md` v2.0  
**Scope note:** This document defines the HTTP contract for the separate TypeScript backend deployed on Vercel. It does not implement endpoints, select a backend web framework, define SQL tables, or introduce new product behavior. Illustrative JSON is contract shape, not code.

---

## 1. Scope and reading order

| Document | Responsibility |
|---|---|
| `API_DESIGN.md` | This document: endpoints, authorization, validation, errors, pagination, idempotency, layering |
| `openapi.yaml` | Machine-readable OpenAPI 3.0.3 contract for the versioned API surface |

The API is a **framework-agnostic HTTP contract** implemented by the approved TypeScript server. The architecture has not selected Express, Fastify, Hono, NestJS, or any other backend framework; route handlers are described by responsibility only. Better Auth owns its own endpoints and is not redefined here.

---

## 2. API-relevant unresolved decisions

These items remain unresolved in the approved baselines. The API design stays neutral rather than inventing behavior.

| ID | Unresolved item | API impact | Neutral stance in this design |
|---|---|---|---|
| AMB-002 | SSLCommerz status-to-outcome mapping | Which provider statuses produce defined outcomes | Only provider-reported success has a defined effect. Other verified statuses are acknowledged and logged with no state change and no invented user flow. |
| AMB-003 | Email delivery failure behavior | Whether an outbox/retry API is needed | No email status or retry endpoint exists. Email is dispatched after commit; failures are logged. |
| AMB-004 | Search validation, sorting, zero results, date edge cases | Search parameter semantics and sort allowlist | Basic origin/destination/date search is exposed; sort fields are explicitly provisional. |
| AMB-006 | Registration field validation | Extra user fields in admin-created users | Only Better Auth core fields plus server-owned `role`. |
| AMB-007 | Booking reference format | Reference format in responses and filters | `bookingReference` is an opaque string; no generation rule is defined here. |
| AMB-008 | Duplicate submission product behavior | Whether repeated submissions should merge | Only technical request idempotency is defined; no cross-submission deduplication rule is invented. |
| AMB-011 | Performance, uptime, retention, audit targets | Rate limits, retention APIs, audit endpoints | No rate-limit contract, retention API, or audit endpoint is defined. |
| AMB-012 | Formatting rules for names, train fields, money | Precise format constraints | Minimal structural validation only; display formatting remains deferred. |
| AMB-013 | Internal refund tracking | Refund/exception endpoints | No refund endpoint or admin exception view exists. |
| DAMB-001 | Train template vs dated service | Meaning of `departureDate` and availability keys | `departureDate` is accepted as a search criterion; matching semantics stay deferred. Availability is keyed by the current `trainId`. |

---

## 3. Base URL, versioning, and documentation

| Item | Decision |
|---|---|
| Path prefix | `/api/v1` for all endpoints defined in this document. |
| Deployment mapping | Vercel rewrites `/api/*` to the separate server project, as approved in architecture section 4.2. |
| Auth exception | Better Auth is mounted at its configured base path (default `/api/auth/*`). Those endpoints are **delegated to Better Auth** and are outside this contract. |
| Versioning style | URI path versioning only. No `Accept`-header or query-parameter versioning. |
| v1 evolution | Additive changes (new optional fields, new endpoints) are allowed within v1. Breaking changes require `/api/v2`. |
| Deprecation | If a v1 operation is retired, respond with `Deprecation` and `Sunset` headers and document the replacement. No deprecated operation exists at this version. |
| machine-readable spec | `docs/api/openapi.yaml`, OpenAPI 3.0.3. `servers` is `/api/v1`; operation paths in YAML are relative to that base. |
| Module ownership | Each operation is annotated with its owning domain module via `x-module` in OpenAPI. |

Full URLs in examples therefore look like `GET /api/v1/trains`.

---

## 4. Authentication and server-side authorization

### 4.1 Delegated authentication

- Registration, login, logout, and session management are owned by **Better Auth** with the MongoDB adapter.
- The browser sends the Better Auth session cookie on every versioned API request. The server validates the session server-side; it does not trust client-provided identity claims.
- Role is stored in `user.role` as a server-owned Better Auth `additionalFields` value with `input: false`. No public or profile endpoint accepts `role` from a non-Admin caller.
- Guest is an access state (no valid session), not a role. Guests may read public catalog data only.

### 4.2 Role rules

| Rule | Enforcement |
|---|---|
| Roles are `PASSENGER`, `OPERATOR`, `ADMIN`. | Enum validated on the server from the persisted user record. |
| Permissions apply regardless of how the capability is accessed. | Every versioned handler performs a server-side session + role check before invoking an application service. |
| Passenger sees only own bookings. | Ownership is derived from the session `userId`, never from a client-supplied user id. |
| Operator/Admin see all bookings. | Unscoped read, still requiring session and role. |
| Only Admin manages users and roles. | Admin-only endpoints; role values validated server-side. |
| No role may change train capacity, cancel, refund, waitlist, or manually amend bookings. | No such endpoint exists; capacity changes are rejected by `PATCH /trains/{trainId}` validation. |
| Provider callbacks are not user-authenticated. | Authenticated by verified SSLCommerz hash fields in the request body; no session is used. |

### 4.3 Endpoint permission matrix

| Operation | Guest | Passenger | Operator | Admin | Provider |
|---|---:|---:|---:|---:|---:|
| `GET /trains` | Yes | Yes | Yes | Yes | No |
| `GET /trains/{trainId}` | Yes | Yes | Yes | Yes | No |
| `GET /trains/{trainId}/availability` | Yes | Yes | Yes | Yes | No |
| `POST /bookings` | No | Yes | No | No | No |
| `GET /bookings` | No | Own only | All | All | No |
| `GET /bookings/{bookingId}` | No | Own only | Any | Any | No |
| `POST /trains` | No | No | Yes | Yes | No |
| `PATCH /trains/{trainId}` | No | No | Yes | Yes | No |
| `POST /admin/users` | No | No | No | Yes | No |
| `PATCH /admin/users/{userId}/role` | No | No | No | Yes | No |
| `GET /payments` | No | No | No | Yes | No |
| `POST /payments/init` | No | Own booking | Any booking | Any booking | No |
| `POST /payments/sslcommerz/ipn` | No | No | No | No | Verified provider |
| `POST /payments/sslcommerz/callback` | No | No | No | No | Verified provider |

Unauthorized session requests return `401 UNAUTHENTICATED`; authenticated but insufficient role returns `403 FORBIDDEN`. A passenger requesting another user's booking receives `404 NOT_FOUND` so no restricted record's existence is exposed.

### 4.4 Provider authentication

- Both SSLCommerz notification endpoints verify provider hash fields from the request body before any database write. Unverified requests return `401` with code `PROVIDER_VERIFICATION_FAILED`.
- The provider transaction id is correlated to `bookings.providerTransactionId`; a callback with no matching booking is acknowledged, logged as an anomaly, and produces no write.
- Provider endpoints never accept a user session and never return another passenger's personal data.

---

## 5. API conventions

### 5.1 Content types and envelopes

- Request and response bodies: `application/json; charset=utf-8`.
- Exception: SSLCommerz notification endpoints accept `application/x-www-form-urlencoded` (and JSON if the integration is configured that way). The server parses both; verification uses provider hash fields.
- Single-object responses use the object directly. Collection responses use the pagination envelope in section 5.5.
- Timestamps are ISO 8601 UTC strings in responses. User-facing train times are rendered in Asia/Dhaka by the client from the stored local-time strings; the API does not invent display formatting.
- Money is represented as `{ "amountMinor": 170000, "currency": "BDT" }`. Integer minor units avoid floating point; display formatting is deferred under AMB-012.

### 5.2 Validation

- Validation uses **Zod schemas at the API boundary**, shared with the client through a shared contract package, as approved in architecture sections 4.2 and 5.2.
- Path parameters, query parameters, headers, and bodies are all validated before an application service is called.
- Bodies are strict: unknown fields are rejected so clients cannot attempt mass assignment (for example, injecting `role`, `status`, or a booking reference). Unrecognized fields return `400 VALIDATION_ERROR`.
- `capacity` and `confirmedCount` are recognized as server-owned fields on train operations. Supplying either is rejected with `403 CAPACITY_CHANGE_FORBIDDEN`, which is more specific than a generic unknown-field error.
- Identifier format: `trainId`, `bookingId`, and `userId` must be valid BSON ObjectId hex strings for application ids; `userId` from Better Auth is a string id and is validated as a non-empty opaque string.
- Cross-field rules enforced at the boundary:
  - `quantity` is an integer between 1 and 100.
  - `passengerNames.length === quantity`.
  - `origin` and `destination` are non-empty strings; identical values are accepted structurally but search-result semantics are deferred under AMB-004.
  - `departureDate` is `YYYY-MM-DD`, interpreted in Asia/Dhaka.
  - `sort` and filter fields must be on the endpoint allowlist.
- Business validation (for example, quantity versus current remaining seats) is performed by the application/domain service, not by the route handler. See `BUSINESS_RULES.md` BINV-003 and BINV-005.

### 5.3 Standardized error responses

All errors use one envelope:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "requestId": "req_01J8ZS4K2M",
    "issues": [
      {
        "path": "passengerNames",
        "code": "COUNT_MISMATCH",
        "message": "Passenger name count must equal ticket quantity."
      }
    ]
  }
}
```

| Field | Type | Notes |
|---|---|---|
| `error.code` | string | Stable machine-readable code from the table below. |
| `error.message` | string | Human-readable summary; never contains secrets or raw provider payloads. |
| `error.requestId` | string | Correlation id used in structured logs. |
| `error.issues` | array? | Present for validation/conflict errors; each has `path`, `code`, `message`. |
| `error.details` | object? | Optional structured context such as allowed sort fields. |

| HTTP | `error.code` | Meaning |
|---:|---|---|
| 400 | `INVALID_REQUEST` | Malformed JSON, invalid id, unsupported query shape. |
| 400 | `VALIDATION_ERROR` | Schema or cross-field validation failed. |
| 401 | `UNAUTHENTICATED` | Missing, expired, or invalid session. |
| 401 | `PROVIDER_VERIFICATION_FAILED` | Provider hash verification failed. |
| 403 | `FORBIDDEN` | Authenticated role lacks the capability. |
| 403 | `CAPACITY_CHANGE_FORBIDDEN` | Attempt to modify `capacity`; no role may do so. |
| 404 | `NOT_FOUND` | Resource absent, or passenger requesting another user's booking. |
| 405 | `METHOD_NOT_ALLOWED` | Method not supported on the resource. |
| 409 | `IDEMPOTENCY_KEY_REUSE` | Same key reused with a different payload. |
| 409 | `QUANTITY_EXCEEDS_AVAILABILITY` | Quantity exceeds currently displayed remaining seats. |
| 409 | `BOOKING_NOT_PENDING` | Booking is already in a terminal state. |
| 409 | `CHECKOUT_ALREADY_STARTED` | Checkout initiation replayed with conflicting data. |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | Wrong content type. |
| 502 | `UPSTREAM_UNAVAILABLE` | SSLCommerz checkout initiation failed. |
| 500 | `INTERNAL_ERROR` | Unexpected failure; details logged, never echoed verbatim. |

Provider notification endpoints deliberately return `200` for verified but anomalous notifications (for example, unknown transaction id) to avoid retry storms; the anomaly is logged through `requestId`.

### 5.4 Error handling in handlers

A route handler maps service outcomes to status codes and error codes; it does not formulate business decisions. For example, an availability conflict raised by the availability module becomes `409 QUANTITY_EXCEEDS_AVAILABILITY`; a missing booking becomes `404 NOT_FOUND`. Domain messages are not assembled in handlers.

### 5.5 Pagination, filtering, and sorting

Applies to `GET /trains` and `GET /bookings`.

| Parameter | Type | Default | Max | Notes |
|---|---|---|---|---|
| `page` | integer | 1 | — | 1-based; below 1 is invalid. |
| `pageSize` | integer | 20 | 100 | Above 100 is invalid. |
| `sort` | string | see endpoint | — | Format `field:asc` or `field:desc`; one field only in v1. |

Response envelope:

```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 137,
    "totalPages": 7,
    "hasNext": true
  }
}
```

| Endpoint | Filters | Sort allowlist (default first) | Status |
|---|---|---|---|
| `GET /trains` | `origin` (required), `destination` (required), `departureDate` (required) | `departureTime:asc`, `fare:asc`, `createdAt:desc` | Sort fields provisional under AMB-004. |
| `GET /bookings` | `status`, `trainId`, `fromDate`, `toDate`, `userId` (staff only) | `createdAt:desc`, `confirmedAt:desc` | Stable for v1. |

- Offset pagination is used for v1. Cursor pagination may be introduced in a later version without breaking v1.
- `fromDate`/`toDate` filter on `createdAt` and use `YYYY-MM-DD` in Asia/Dhaka.
- Invalid filter or sort fields return `400 VALIDATION_ERROR` with `details.allowedValues`.
- Sorting and filtering are applied by repositories over the indexes defined in `INDEX_STRATEGY.md`; handlers do not sort in memory.

---

## 6. Endpoint catalog

### 6.1 Public catalog — `catalog` and `availability` modules

#### `GET /api/v1/trains`

Search trains. Response: paginated `TrainSummary` including advisory `remainingSeats`. Requires public access; no session.

Query example: `?origin=Dhaka&destination=Chattogram&departureDate=2026-12-05&page=1&pageSize=20&sort=departureTime:asc`

#### `GET /api/v1/trains/{trainId}`

Read a single train's catalog projection. Useful for booking review. No session required. No `confirmedCount` is exposed.

#### `GET /api/v1/trains/{trainId}/availability`

Read current availability for one train.

```json
{
  "trainId": "691f1c2a4f8e5b0012345678",
  "capacity": 100,
  "remainingSeats": 63,
  "advisory": true,
  "note": "Availability is advisory until payment succeeds."
}
```

`advisory: true` is mandatory in the response so clients cannot mistake the value for a reservation. This endpoint is a read of `trains.confirmedCount`; it never mutates it.

### 6.2 Passenger bookings — `booking` and `payment` modules

#### `POST /api/v1/bookings`

Creates a `PENDING_PAYMENT` booking and initiates SSLCommerz hosted checkout in one use case.

Headers: `Idempotency-Key: <UUIDv4>` (required).

Request:

```json
{
  "trainId": "691f1c2a4f8e5b0012345678",
  "quantity": 2,
  "passengerNames": ["Ayesha Rahman", "Rahim Rahman"]
}
```

Response `201 Created`:

```json
{
  "booking": {
    "id": "691f1d10bf77a2001a4b0001",
    "status": "PENDING_PAYMENT",
    "quantity": 2,
    "trainId": "691f1c2a4f8e5b0012345678",
    "tickets": [
      { "passengerName": "Ayesha Rahman" },
      { "passengerName": "Rahim Rahman" }
    ],
    "createdAt": "2026-11-28T10:00:00Z"
  },
  "checkout": {
    "provider": "SSLCOMMERZ",
    "providerTransactionId": "txn_01J8ZR0P9Y",
    "redirectUrl": "https://sandbox.sslcommerz.com/...",
    "amount": { "amountMinor": 170000, "currency": "BDT" }
  }
}
```

Important semantics:

- No seat is held or decremented; no booking reference and no payment record are created at this step.
- `quantity` is checked against displayed remaining seats, but that check is advisory under BINV-006.
- The client redirects the passenger to `redirectUrl`. After the provider returns, the client reads the final outcome through `GET /api/v1/bookings/{bookingId}`.
- A replay with the same key and identical body returns the original response with `Idempotency-Replayed: true`. Reuse with a different body returns `409 IDEMPOTENCY_KEY_REUSE`.

#### `GET /api/v1/bookings`

Passenger: own confirmed/pending/paid-unconfirmed bookings only. Operator/Admin: all bookings. Supports the filters and sorting in section 5.5.

#### `GET /api/v1/bookings/{bookingId}`

Returns one booking. Passenger ownership is checked against the session user id. For `PAID_UNCONFIRMED`, the response includes the refund notice:

```json
{
  "refundNotice": {
    "code": "REFUND_48H",
    "message": "Ticket is not available anymore. Your money will be refunded in 48 hours."
  }
}
```

The message is generated server-side from the approved constant; it is never read from a database text field. No refund endpoint, refund status, or automatic refund exists.

### 6.3 Staff train management — `catalog` module

#### `POST /api/v1/trains`

Operator/Admin create a train. Request:

```json
{
  "name": "Dhaka Express",
  "number": "EX-101",
  "origin": "Dhaka",
  "destination": "Chattogram",
  "departureTime": "08:30",
  "arrivalTime": "17:45",
  "fare": { "amountMinor": 85000, "currency": "BDT" }
}
```

`capacity` is not accepted. If supplied, validation rejects it with `403 CAPACITY_CHANGE_FORBIDDEN`. The service sets capacity to 100.

#### `PATCH /api/v1/trains/{trainId}`

Operator/Admin update schedule fields and fare only. `capacity` and `confirmedCount` are server-owned; supplying either returns `403 CAPACITY_CHANGE_FORBIDDEN`. At least one allowed field is required. Confirmed bookings are not affected by later train edits because they store their own paid amount and details.

### 6.4 Admin user and role management — `identity` and `admin` modules

#### `POST /api/v1/admin/users`

Admin creates a user through a server-only path that calls Better Auth's server API/adapter. Role is accepted here because the caller is an authenticated Admin; it is still validated server-side.

```json
{
  "name": "Staff Member",
  "email": "staff@example.com",
  "password": "<server-validated>",
  "role": "OPERATOR"
}
```

#### `PATCH /api/v1/admin/users/{userId}/role`

Admin changes a role among the three approved values.

```json
{ "role": "ADMIN" }
```

No client-supplied role is accepted on registration, profile updates, or any non-Admin endpoint. Initial Admin provisioning remains operational (AMB-009); no bootstrap endpoint exists.

### 6.5 SSLCommerz provider notifications — `payment` module

Both endpoints are server-to-server/provider-facing, require hash verification, and share one idempotent application operation.

#### `POST /api/v1/payments/sslcommerz/ipn`

Primary authoritative IPN. Content type: `application/x-www-form-urlencoded` (or configured JSON). It triggers the payment-success transaction when the verified notification reports success.

Response `200`:

```json
{ "received": true, "duplicate": false, "outcome": "CONFIRMED" }
```

`outcome` is one of `CONFIRMED`, `PAID_UNCONFIRMED`, `NO_OP`. `duplicate: true` means the transaction id had already been processed; no write, email, or notice was repeated.

#### `POST /api/v1/payments/sslcommerz/callback`

Browser-return callback. It performs the same verified, idempotent processing as the IPN so that either notification can be first. The response is JSON with an additional `clientResultPath` that the web client uses to navigate to the booking result view:

```json
{
  "received": true,
  "duplicate": false,
  "outcome": "CONFIRMED",
  "clientResultPath": "/bookings/691f1d10bf77a2001a4b0001"
}
```

Both endpoints return `200` for verified anomalies (unknown transaction id, booking already terminal) to prevent provider retries; they log the anomaly via `requestId`. Unverified requests return `401 PROVIDER_VERIFICATION_FAILED`.

Only success has a defined effect under AMB-002. Failure, cancel, pending, and unknown statuses are acknowledged with `outcome: NO_OP` and logged; no new product flow is invented.

### 6.6 Payment checkout and records — `payment` module

Both operations require a Better Auth session. Payment records are financial data and are visible to Admin only.

#### `GET /api/v1/payments`

Admin-only read of recorded payment transactions. A Passenger or Operator receives `403 FORBIDDEN`; a guest receives `401 UNAUTHENTICATED`. The response is `Cache-Control: no-store`.

Response `200`:

```json
{ "data": [ { "_id": "6921a1...", "bookingId": "691f1d10bf77a2001a4b0001", "provider": "SSLCOMMERZ", "providerTransactionId": "txn_...", "status": "SUCCEEDED" } ] }
```

The assistant exposes the latest payment summary to Operators and Admins only through its scoped chat context; it is not a substitute for this endpoint.

#### `POST /api/v1/payments/init`

Starts an SSLCommerz checkout for one booking. Request body:

```json
{ "bookingId": "691f1d10bf77a2001a4b0001" }
```

Rules, all enforced server-side from the verified session:

- Guest → `401 UNAUTHENTICATED`.
- Passenger requesting another passenger's booking → `404 NOT_FOUND`, identical to a missing booking, so ownership is never exposed (BINV-014).
- Operator and Admin may start a checkout for any booking; staff still cannot create bookings (BINV-018).
- Booking is not `PENDING_PAYMENT` → `409 BOOKING_NOT_PAYABLE`; a terminal booking is never charged twice.
- Amount is `trains.fare.amountMinor × bookings.quantity`, derived on the server; no client-supplied amount is read.
- `SERVER_HOST_URL` or the SSLCommerz credentials missing → `503 PAYMENT_UNAVAILABLE`; provider failure → `502 UPSTREAM_ERROR`.

Response `200`:

```json
{ "success": true, "url": "https://sandbox.sslcommerz.com/EasyCheckOut/..." }
```

---

## 7. Seat availability and reservation operations

### 7.1 Availability operations (exist)

| Operation | Purpose | Mutation |
|---|---|---|
| `GET /trains` | List availability as advisory `remainingSeats` per train | None |
| `GET /trains/{trainId}` | Train detail for review | None |
| `GET /trains/{trainId}/availability` | Explicit availability read with `advisory: true` | None |

Availability is derived as `capacity - confirmedCount` from `trains` and is never cached.

### 7.2 Reservation operations (intentionally absent)

There is no reservation API in MVP. The following do **not** exist. Requests to them are unmapped (`404`) or unsupported (`405`); they must not be added as shortcuts.

| Absent operation | Reason |
|---|---|
| `POST /trains/{trainId}/holds` | Seat holds were removed by approved product decision (FR-029, ADR-0008). |
| `POST /trains/{trainId}/reservations` | Same; no reservation concept exists. |
| `PATCH /bookings/{bookingId}/hold` | No hold lifecycle field exists. |
| `DELETE /trains/{trainId}/holds/{holdId}` | No hold-expiry job or hold identity exists. |
| `POST /bookings/{bookingId}/confirm` | Confirmation occurs only from a verified provider success notification, never from a client call. |
| `POST /payments/{id}/refund`, `DELETE /bookings/{id}` | Cancellation/refund are out of MVP. |
| `POST /bookings` with `seats`, `seatNumber`, `coach`, `seatClass` | Seat identity and selection are out of MVP. |
| `PATCH /trains/{trainId}` with `capacity` | Capacity is fixed at 100 for all roles. |

`POST /bookings` is **not** a reservation: it creates a pending request and does not decrement capacity. The only authoritative capacity mutation happens inside the server-side payment-success transaction described in `TRANSACTION_STRATEGY.md`; it is not exposed as a client-callable operation.

---

## 8. End-to-end flows

### 8.1 Booking and confirmation

```mermaid
sequenceDiagram
    participant C as Web Client
    participant A as /api/v1
    participant S as Application Services
    participant SSL as SSLCommerz
    participant DB as MongoDB Atlas

    C->>A: GET /trains?origin&destination&departureDate
    A->>S: TrainSearchService + AvailabilityReadService
    S->>DB: Read trains
    A-->>C: Paginated trains with advisory remainingSeats

    C->>A: POST /bookings (Idempotency-Key)
    A->>S: Booking submission use case
    S->>DB: Insert PENDING_PAYMENT booking
    S->>SSL: Start hosted checkout
    A-->>C: 201 booking + checkout.redirectUrl

    C->>SSL: Passenger pays
    SSL->>A: POST /payments/sslcommerz/ipn (verified)
    A->>S: Payment success use case
    S->>DB: Transaction: payment record + capacity guard + booking status
    S-->>A: CONFIRMED or PAID_UNCONFIRMED or NO_OP
    A-->>SSL: 200 received

    C->>A: GET /bookings/{bookingId}
    A-->>C: Final status (reference or exact refund message)
```

### 8.2 Idempotent replay

- Same `Idempotency-Key` + same body ⇒ original `201` body with `Idempotency-Replayed: true`; no new booking or checkout call.
- Same key + different body ⇒ `409 IDEMPOTENCY_KEY_REUSE`.
- Same verified provider transaction delivered twice (IPN, callback, or both) ⇒ first delivery performs the terminal transition; later deliveries return `duplicate: true` with no repeated side effects.

---

## 9. Keeping business logic out of route handlers

### 9.1 Layer responsibilities

| Layer | Allowed work | Forbidden work |
|---|---|---|
| Route handler | Parse path/query/body/headers, apply Zod schemas, check session and role, call one application service, map outcome to HTTP status/error code | Capacity arithmetic, payment decisions, provider SDK calls, direct MongoDB queries, email sending, role mutation logic |
| Application service | Orchestrate use case, define transaction boundary, call domain modules and repositories | HTTP status codes, response envelopes |
| Domain modules | Enforce rules and lifecycle state (`catalog`, `availability`, `booking`, `payment`, `identity`, `admin`) | HTTP concerns, provider SDKs |
| Repositories/adapters | MongoDB access, SSLCommerz adapter, email adapter | Business rules |
| Platform | Config, logging, shared contracts | Domain decisions |

### 9.2 Endpoint-to-module map

| Endpoint | Application use case | Owning modules | Primary collections |
|---|---|---|---|
| `GET /trains`, `GET /trains/{id}` | Train search/detail | `catalog` | `trains` |
| `GET /trains/{id}/availability` | Availability read | `availability` | `trains` |
| `POST /bookings` | Booking submission + checkout start | `booking`, `payment` | `bookings` (read `trains`) |
| `GET /bookings*` | Booking history/detail | `booking` | `bookings` |
| `POST /trains`, `PATCH /trains/{id}` | Train management | `catalog`, `admin` | `trains` |
| `POST /admin/users`, `PATCH /admin/users/{id}/role` | User/role management | `identity`, `admin` | `user`, `account` via Better Auth |
| `GET /payments` | Payment records (Admin) | `payment`, `admin` | `payments` |
| `POST /payments/init` | Checkout start for one booking | `payment`, `booking` | `bookings`, `trains` |
| `POST /payments/sslcommerz/*` | Verified provider notification | `payment`, `availability`, `booking`, `notification` | `payments`, `trains`, `bookings` |

### 9.3 Handler checklist

1. Validate before calling a service; reject unknown fields.
2. Derive `userId` from the validated session, never from the request body or query.
3. Call exactly one application service per mutation request.
4. Translate service outcomes through a single error-mapping table.
5. Do not send email or perform provider calls from a handler.
6. Include `requestId` in every response and log line.

---

## 10. Observability and correlation

- Every response includes an `X-Request-Id` header; error bodies repeat it as `error.requestId`.
- Structured logs record: booking submission accepted/rejected, callback received, verification result, availability decision, booking confirmed, refund notice shown, email requested, access denied.
- Never log passwords, session tokens, provider secrets, card data, or full passenger lists.
- Callback duplicate rates and write conflicts are monitored through structured logs, as approved in architecture section 11.

---

## 11. Deferred API items

| Item | Deferred because |
|---|---|
| Email status/retry/outbox endpoints | AMB-003 |
| Refund/exception endpoints | AMB-013, manual refund decision |
| Cancellation, waitlist, seat-selection endpoints | FR-026, FR-027 |
| Hold/reservation endpoints | FR-029, ADR-0008 |
| Provider failure/cancel/pending status flows | AMB-002 |
| Search validation and final sort semantics | AMB-004 |
| Additional registration/profile fields | AMB-006 |
| Cross-submission deduplication endpoint or key | AMB-008 |
| Rate-limit contract, retention/audit endpoints | AMB-011 |
| Dated-service/search-by-service-date parameters | DAMB-001 |

---

## 12. Verification checklist

1. Confirm every endpoint in section 6 has a matching OpenAPI operation with the same method and path.
2. Confirm each operation's `x-module` matches the module map in section 9.2.
3. Confirm no endpoint writes `capacity`, `confirmedCount`, or booking status directly from a client.
4. Confirm no hold, reservation, cancellation, refund, or seat endpoint exists.
5. Confirm passenger booking routes derive ownership from the session, not a client parameter.
6. Confirm `Idempotency-Key` replay and provider duplicate callbacks produce no duplicate side effects.
7. Confirm error envelopes, codes, and status codes match section 5.3.
8. Confirm pagination defaults and allowlists match section 5.5.
9. Confirm the exact refund message text is returned only from the server-side approved constant.
10. Re-check this document when any item in section 2 is resolved.
