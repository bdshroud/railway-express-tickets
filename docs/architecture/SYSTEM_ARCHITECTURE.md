# System Architecture — Railway Ticket Booking System

**Version:** System Architecture v2.0  
**Status:** Approved baseline  
**Sources:** `docs/requirements/SRS.md` v2.0, `docs/domain/DOMAIN_MODEL.md` v2.0  
**Scope note:** This document defines architecture only. It does not define MongoDB collections, implementation code, or UI components. No dependencies are installed by this document.

---

## 1. Architecture principles

1. **Correctness at payment success:** No hold exists in MVP; availability is authoritative only when payment succeeds.
2. **Separate deployables, modular server:** Client and server deploy independently, but the server remains internally modular.
3. **Server-side authority:** Roles, capacity, availability checks, and payment outcome handling are server-owned.
4. **MongoDB with atomic writes:** Capacity confirmation uses atomic conditional updates and appropriate indexes.
5. **Simple operations:** Both applications deploy to Vercel; database is managed MongoDB Atlas.
6. **No invented workflows:** Failure, automatic refund, and hold behaviors remain future-version work.

---

## 2. Decision summary

| ID | Area | Decision |
|---|---|---|
| AD-001 | Application architecture | Separate client and server deployments |
| AD-002 | Frontend | Next.js + TypeScript + shadcn |
| AD-003 | Backend | Separate TypeScript server deployed on Vercel |
| AD-004 | Module boundaries | Server organized into domain-aligned modules |
| AD-005 | Database | MongoDB Atlas replica set/sharded cluster |
| AD-006 | Caching | No seat-availability cache; no Redis in MVP |
| AD-007 | Authentication | Better Auth with MongoDB adapter; roles server-side only |
| AD-008 | Payment | SSLCommerz hosted checkout with verified callback/IPN |
| AD-009 | Notifications | Transactional email after confirmed booking |
| AD-010 | Background processing | No background jobs in MVP |
| AD-011 | Observability | Structured logs + Vercel Logs; Sentry optional |
| AD-012 | Deployment | Two Vercel projects: web client and API server |

Full rationale is in `docs/architecture/ADR/`.

---

## 3. C4-style architecture diagram

```mermaid
flowchart LR
    passenger[Person: Passenger]
    staff[Person: Admin / Operator]

    subgraph WEB[Vercel Project 1: Next.js Client]
        ui[Container: Web UI<br/>Public, Passenger, Staff screens<br/>shadcn components]
    end

    subgraph API[Vercel Project 2: Server Application]
        http[Container: API Handlers]
        services[Container: Application Services]
        modules[Container: Domain Modules<br/>Identity, Catalog, Availability, Booking, Payment, Notification, Admin]
        auth[Container: Better Auth]
    end

    subgraph EXTERNAL[External Systems]
        ssl[SSLCommerz]
        mail[Email Provider]
        atlas[(MongoDB Atlas)]
    end

    passenger --> ui
    staff --> ui
    ui --> http : HTTPS /api/*
    http --> auth
    http --> services
    services --> modules
    modules --> atlas
    auth --> atlas
    services --> ssl
    ssl --> http : callback/IPN
    services --> mail
```

---

## 4. Application architecture

### 4.1 Separate client and server

| Application | Deployment | Responsibility |
|---|---|---|
| Next.js client | Vercel project | Public screens, passenger screens, staff screens, form interaction |
| TypeScript server | Vercel project | API handlers, Better Auth, domain rules, MongoDB access, SSLCommerz callbacks, email sending |

The client never writes availability, booking state, payment outcomes, or roles directly.

### 4.2 Client/server communication

- Client calls server over HTTPS.
- Prefer same-origin-style routing using Vercel rewrites such as `/api/*` to reduce CORS and cookie complexity.
- If separate domains are used, configure CORS, cookies, and CSRF deliberately.
- Shared TypeScript/Zod contracts should live in a shared package.
- API versioning is recommended from the start, e.g. `/api/v1/...`.

### 4.3 Internal server structure

```text
Server application
├── API handlers
│   └── request parsing, response mapping, session checks
├── Application services
│   └── use-case orchestration and transaction boundaries
├── Domain modules
│   └── business rules and lifecycle logic
├── Infrastructure adapters
│   ├── MongoDB repositories
│   ├── SSLCommerz adapter
│   └── email adapter
└── Platform
    ├── config
    └── logging
```

Separate deployment does **not** mean an unstructured server. Module boundaries remain mandatory.

---

## 5. Frontend and backend technologies

### 5.1 Frontend

| Area | Decision |
|---|---|
| Framework | Next.js |
| Language | TypeScript |
| Components | shadcn |
| Styling | Tailwind CSS, as used by shadcn |
| Validation | Shared Zod schemas where practical |
| Screens | As defined in `SCREEN_SPECIFICATIONS.md` |

### 5.2 Backend

| Area | Decision |
|---|---|
| Runtime | TypeScript on Vercel |
| API shape | HTTP API handlers |
| Auth | Better Auth server instance |
| Data access | MongoDB driver or thin repository layer |
| Validation | Zod at API boundary |
| External integration | SSLCommerz adapter and email adapter |

### 5.3 Trade-offs

| Option | Benefit | Drawback | Decision |
|---|---|---|---|
| Separate client/server | Independent deployability, clear API boundary | More config, contracts, CORS/cookie care | Approved |
| Modular monolith | Simpler operations | Single deployment unit | Not selected |
| shadcn | Fast UI development with React/Tailwind | Still requires product-defined states | Approved |
| Separate SPA framework | More frontend independence | Another framework/stack to learn | Not selected |

---

## 6. Module boundaries

| ID | Module | Owns | Responsibility |
|---|---|---|---|
| MOD-001 | `identity` | Account, Role, Better Auth integration | Authentication and role lookup |
| MOD-002 | `catalog` | Train, Schedule, RouteKey, fare | Search and train management |
| MOD-003 | `availability` | SeatInventory | Remaining seats and atomic capacity decision |
| MOD-004 | `booking` | Booking, Ticket, BookingReference, BookingStatus | Booking lifecycle and history |
| MOD-005 | `payment` | Payment, PaymentOutcome, SSLCommerz adapter | Checkout and callback verification |
| MOD-006 | `notification` | ConfirmationEmailContent, email adapter | Confirmation email |
| MOD-007 | `admin` | Staff workflows | Train management, booking visibility, user/role management |
| MOD-008 | `platform` | Config, logging, contracts | Cross-cutting concerns |

### Dependency rules

1. API handlers call application services.
2. Application services orchestrate modules.
3. Domain modules do not import UI or provider SDKs.
4. MongoDB access is isolated in repositories/adapters.
5. Better Auth, SSLCommerz, and email details do not leak into domain modules.
6. Availability decisions are server-side only.

---

## 7. Database and caching

### 7.1 MongoDB Atlas

| Area | Decision |
|---|---|
| Provider | MongoDB Atlas |
| Cluster type | Replica set or sharded cluster that supports transactions |
| Reason | Team familiarity, Better Auth adapter support, atomic confirmation needs |
| Risk | Poor document modeling can weaken booking correctness |

### 7.2 Important database behaviors

| Concern | Requirement |
|---|---|
| Capacity confirmation | Atomic conditional update so only available seats can be confirmed |
| Concurrency | Handle write-conflict retries safely |
| Idempotency | Unique indexes for payment callback/idempotency keys |
| Booking reference | Unique index once format is defined |
| Auth | Better Auth adapter creates required user/session indexes |
| Remaining seats | Derived from confirmed tickets only; no hold count |

No MongoDB collections are defined in this document.

### 7.3 Caching

| Cache | MVP decision |
|---|---|
| Static assets | Use Vercel CDN behavior |
| Seat availability | Do not cache |
| Search results | Do not cache |
| Redis | Do not introduce in MVP |
| Catalog cache | Possible future optimization only |

Rationale: availability can change when payments succeed; caching it could mislead passengers.

---

## 8. Authentication

### 8.1 Decision

Use **Better Auth** with its MongoDB adapter.

Requirements:

- Email/password credentials for MVP
- Session validation server-side
- Role stored and interpreted server-side only
- Passenger/Operator/Admin roles
- No email verification in MVP
- No client-side role authority
- Secure cookies and production secrets managed in Vercel environment variables

### 8.2 Role enforcement

| Capability | Server-side rule |
|---|---|
| Public search | No session required |
| Booking | Passenger role required |
| Own booking history | Passenger ownership check required |
| All bookings | Operator or Admin role required |
| Train management | Operator or Admin role required |
| User/role management | Admin role required |
| Capacity change | Denied to all roles |

### 8.3 Open operational issue

Initial Admin provisioning remains deferred under AMB-009. A controlled operational bootstrap is required before production, but no product flow is defined.

---

## 9. Payment and notifications

### 9.1 Payment flow

```mermaid
sequenceDiagram
    participant P as Passenger
    participant UI as Next.js Client
    participant API as Server API
    participant AVAIL as Availability Module
    participant SSL as SSLCommerz
    participant MAIL as Email Provider

    P->>UI: Submit booking details
    UI->>API: Create booking/payment request
    API->>SSL: Start hosted checkout
    P->>SSL: Pay
    SSL-->>API: Callback/IPN
    API->>API: Verify callback and idempotency
    API->>AVAIL: Atomic availability check at payment success
    alt Seats available
        AVAIL-->>API: Confirmed
        API->>MAIL: Request confirmation email
        API-->>UI: Booking confirmed
    else Seats unavailable
        AVAIL-->>API: Not available
        API-->>UI: Refund notice message
    end
```

### 9.2 Payment decisions

- Hosted checkout only; no card data collected by our applications.
- Verify callback/IPN server-side.
- Use idempotency keys to prevent duplicate confirmations.
- Only provider-reported success has a defined effect.
- If seats are unavailable, do not confirm booking and show the exact message.
- No automatic refund.

### 9.3 Notifications

- Send confirmation email only after confirmed booking.
- Email content: booking reference, train details, passenger names, total paid.
- Delivery failure and retry behavior are deferred.

---

## 10. Background processing

No background jobs are required for MVP.

| Previously considered job | MVP status |
|---|---|
| Hold expiry | Removed; no hold exists |
| Automatic refund | Out of MVP |
| Email retry | Out of MVP |
| Cleanup jobs | Not defined |

Future versions may add scheduled jobs for holds, refunds, or retries.

---

## 11. Logging and monitoring

### 11.1 Structured logs

Log these events without sensitive data:

- booking submission accepted/rejected
- payment callback received
- callback verification result
- availability check result
- booking confirmed
- ticket-unavailable/refund notice shown
- confirmation email requested
- access denied

Do not log passwords, tokens, card data, or unnecessary passenger data.

### 11.2 Monitoring

| Area | Signal |
|---|---|
| API errors | Unexpected exceptions and failed requests |
| Payment callbacks | Verification failures and duplicate callbacks |
| Availability checks | Write conflicts or confirmation failures |
| Email | Send failures logged; retry UI deferred |
| Auth | Repeated failed sign-ins where visible |

### 11.3 Tooling

- Vercel Logs for both projects.
- Sentry optional after approval.
- Formal SLAs/SLOs deferred under AMB-011.

---

## 12. Scalability and deployment

### 12.1 Scalability

- Vercel scales both web and API horizontally.
- MongoDB Atlas handles managed scaling.
- Atomic capacity confirmation is the critical correctness path.
- No availability cache reduces stale-read risk.
- Future improvements may include read indexes, caching low-volatility catalog data, or read replicas.

### 12.2 Environments

| Environment | Web | API | Data |
|---|---|---|---|
| Local | local Next.js | local server | local/shared Atlas dev cluster |
| Preview | Vercel preview | Vercel preview | Atlas dev/staging database or branch-equivalent approach |
| Production | Vercel production | Vercel production | Atlas production cluster |

### 12.3 Deployment workflow

1. PR creates web and API preview deployments.
2. CI runs format, lint, typecheck, tests, and build for both apps.
3. Contract tests verify client/server schemas.
4. Reviewer approves.
5. Merge to `main`.
6. Production web and API deploy.
7. Smoke tests cover search, booking, payment callback, confirmation/refund notice, and staff login.

### 12.4 Secrets

Stored as Vercel environment variables:

- `DATABASE_URL`
- `BETTER_AUTH_SECRET`
- `SSLCOMMERZ_*`
- `EMAIL_API_KEY`
- any callback verification secret

No secrets in Git.

---

## 13. Deferred architecture impacts

| Source | Impact |
|---|---|
| AMB-002 | No failure/cancel/pending/unknown payment flow |
| AMB-003 | Email failure logged; no retry flow |
| AMB-004 | Search validation and sorting not finalized |
| AMB-006 | Registration field validation not finalized |
| AMB-007 | Booking reference format not finalized |
| AMB-008 | Idempotency still required technically; product behavior deferred |
| AMB-009 | Initial Admin provisioning unresolved |
| AMB-010 | No support tooling |
| AMB-011 | Performance, uptime, accessibility, retention targets undefined |
| AMB-012 | Field formatting rules undefined |
| AMB-013 | No internal refund tracking/admin exception view |

---

## 14. Approved decisions

The following are now approved and replace the previous proposal:

1. MongoDB Atlas instead of PostgreSQL.
2. Better Auth with MongoDB adapter instead of the previous auth proposal.
3. shadcn for UI component implementation.
4. Separate client and server Vercel deployments instead of a monolith.
5. Next.js client.
6. Server-side-only role enforcement.
7. No 10-minute hold in MVP.
8. Availability check at payment success.
9. No automatic refund.
10. Exact refund message: “Ticket is not available anymore. Your money will be refunded in 48 hours.”
11. 10-minute hold and automatic refund moved to future scope.
