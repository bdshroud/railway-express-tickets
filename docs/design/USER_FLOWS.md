# User Flows — Railway Ticket Booking System

**Version:** User Flows v2.0  
**Status:** Approved baseline  
**Sources:** `docs/requirements/SRS.md` v2.0, `docs/domain/DOMAIN_MODEL.md` v2.0  
**Scope note:** This document defines product journeys and states. It does not implement or prescribe UI code.

---

## 1. Flow inventory

| ID | Persona | Entry point | Success outcome |
|---|---|---|---|
| FLOW-AUTH-01 | Guest / Passenger / Admin | Site entry, sign-in or registration | Authenticated state with role-appropriate access |
| FLOW-SRCH-01 | Guest or authenticated user | Public search entry | Matching trains displayed |
| FLOW-TRAIN-01 | Guest or authenticated user | Search result selection | Train details and remaining seats displayed |
| FLOW-PAX-01 | Passenger | Continue from train details | Passenger names captured for all tickets |
| FLOW-BOOK-01 | Passenger | Booking submission | Confirmed booking after payment success and availability |
| FLOW-REFUND-01 | Passenger | Payment success without availability | Refund notice displayed; no booking confirmed |
| FLOW-HIST-01 | Passenger | Booking history / ticket entry | Own confirmed booking details displayed |
| FLOW-CANCEL-01 | Passenger | Attempt to cancel a booking | No cancellation occurs; capability unavailable in MVP |
| FLOW-ADMIN-01 | Admin / Operator | Staff entry after sign-in | Train, booking, or user administration completed |

---

## 2. Authentication

### FLOW-AUTH-01 — Register or sign in

```mermaid
flowchart TD
    A[User opens the site] --> B{Existing account?}
    B -- No --> C[Choose passenger registration]
    C --> D[Provide approved account fields]
    D --> E[Submit registration]
    E --> F{Registration accepted?}
    F -- Yes --> G[Passenger is signed in]
    F -- No --> ERR1[Registration error state]

    B -- Yes --> H[Choose sign in]
    H --> I[Provide credentials]
    I --> J[Submit sign in]
    J --> K{Sign in accepted?}
    K -- Yes --> L{Account role}
    L -- Passenger --> M[Passenger journey home]
    L -- Admin --> N[Admin landing]
    L -- Operator --> O[Operator landing]
    K -- No --> ERR2[Sign-in error state]
```

**User actions:** open site, register or sign in, provide credentials, submit.  
**System responses:** create account, establish role-appropriate signed-in state, deny failed authentication.  
**Success states:** passenger can search/book; admin/operator can access staff flows.  
**Error states:** invalid credentials deny access; validation rules deferred under AMB-006.

---

## 3. Train search and results

### FLOW-SRCH-01 — Search trains

```mermaid
flowchart TD
    A[User opens search entry] --> B[Enter origin]
    B --> C[Enter destination]
    C --> D[Enter departure date]
    D --> E[Submit search]
    E --> F[System evaluates search criteria]
    F --> G[Matching trains displayed]
    G --> H[Show required train fields and remaining seats]
    F --> ERR1[No-result or invalid-criteria behavior deferred]
```

**User actions:** enter origin, destination, date; submit search; select train.  
**System responses:** display matching trains with required fields in BDT and Bangladesh timezone.  
**Success states:** matching trains displayed.  
**Error states:** no-result presentation, invalid criteria, sorting, and identical origin/destination deferred under AMB-004.

---

## 4. Train details and availability

### FLOW-TRAIN-01 — Review train details

```mermaid
flowchart TD
    A[User selects a train result] --> B[System shows train details]
    B --> C[Display route, schedule, fare, and remaining seats]
    C --> D{User wants to continue?}
    D -- Yes, authenticated Passenger --> E[Continue to passenger information]
    D -- Yes, Guest --> F[Prompt to sign in before booking]
    F --> G[Return after sign-in]
    D -- No --> H[Return to search results]
```

**User actions:** select train; review details; continue or sign in.  
**System responses:** display route, schedule, fare, and remaining seats; enforce login before booking.  
**Success states:** authenticated passenger proceeds to passenger information.  
**Error states:** quantity above remaining seats is rejected later; date occurrence identity deferred under DAMB-001.

---

## 5. Passenger information

### FLOW-PAX-01 — Capture passenger details

```mermaid
flowchart TD
    A[Passenger continues from train details] --> B[Select ticket quantity]
    B --> C{Quantity between 1 and displayed remaining seats?}
    C -- No --> ERR1[Reject quantity]
    ERR1 --> B
    C -- Yes --> D[Enter one passenger name per ticket]
    D --> E{Name count equals ticket quantity?}
    E -- No --> ERR2[Reject booking]
    ERR2 --> D
    E -- Yes --> F[Submit booking information]
    F --> G[Proceed to payment]
```

**User actions:** select quantity; enter names; submit.  
**System responses:** validate quantity and name count; proceed to payment.  
**Success states:** valid booking information submitted.  
**Error states:** invalid quantity or name count rejected; name format rules deferred under AMB-012.

---

## 6. Booking and payment

### FLOW-BOOK-01 — Pay and confirm

```mermaid
flowchart TD
    A[Valid booking information submitted] --> B[Redirect to SSLCommerz]
    B --> C[Passenger completes payment]
    C --> D{Provider-reported success?}
    D -- No --> ERR1[Payment outcome flow deferred]
    D -- Yes --> E[Check current availability]
    E --> F{Availability sufficient?}
    F -- Yes --> G[Confirm booking]
    G --> H[Assign booking reference]
    H --> I[Show confirmed state]
    I --> J[Send confirmation email]
    F -- No --> K[Go to refund notice flow]
```

**User actions:** submit booking; pay through SSLCommerz; return after payment.  
**System responses:** redirect to payment; verify success; re-check availability; confirm if seats remain.  
**Success states:** booking state is Confirmed; booking reference assigned; confirmation email generated.  
**Error states:** failure/cancel/pending/unknown statuses deferred under AMB-002; insufficient availability goes to FLOW-REFUND-01.

---

## 7. Refund notice for paid-but-unconfirmed case

### FLOW-REFUND-01 — Payment succeeded but ticket unavailable

```mermaid
flowchart TD
    A[Payment success received] --> B[Current availability checked]
    B --> C{Seats available?}
    C -- Yes --> D[Confirm booking]
    C -- No --> E[Do not confirm booking]
    E --> F[Show exact message]
    F --> G[Manual refund outside application]
    G --> H[MVP flow ends]

    I[In-app refund tracking] --> J[Deferred to future version]
```

**User actions:** view the refund message after payment.  
**System responses:** does not confirm booking; displays the exact approved message; performs no automatic refund.  
**Success states:** passenger is clearly informed; no ticket is issued.  
**Error states:** internal refund tracking/admin exception view is deferred under AMB-013.

**Approved message:**

> Ticket is not available anymore. Your money will be refunded in 48 hours.

---

## 8. Tickets and booking history

### FLOW-HIST-01 — View own bookings and ticket details

```mermaid
flowchart TD
    A[Passenger signs in] --> B[Open booking history]
    B --> C[System lists only own confirmed bookings]
    C --> D[Display reference, train details, names, total paid, status]
    D --> E{User selects a booking?}
    E -- No --> F[History remains available]
    E -- Yes --> G[Show booking detail]
    G --> H[No seat, coach, or class shown]
    C --> ERR1{Unauthorized access attempt?}
    ERR1 -- Yes --> ERR2[Deny access]
```

**User actions:** sign in; open history; select booking.  
**System responses:** show only own confirmed bookings with required fields.  
**Success states:** passenger views ticket details.  
**Error states:** unauthorized access denied; empty-history presentation deferred; ticket number format deferred under AMB-007.

---

## 9. Cancellation

### FLOW-CANCEL-01 — Cancellation attempt

```mermaid
flowchart TD
    A[Passenger has a confirmed booking] --> B{Looks for cancellation action?}
    B -- Yes --> C[No cancellation capability available]
    C --> D[Booking remains confirmed]
    B -- Direct access attempt --> E[Capability unavailable state]
    E --> D
    F[Future version] --> G[Cancellation, refund workflow, and automatic refund rules]
```

**User actions:** attempt to find or access cancellation.  
**System responses:** no cancellation/refund workflow is provided; booking remains confirmed.  
**Success states:** no cancellation occurs.  
**Error states:** cancel, refund workflow, and waitlist attempts are unavailable.

---

## 10. Administration

### FLOW-ADMIN-01 — Admin and operator administration

```mermaid
flowchart TD
    A[Admin or Operator signs in] --> B{Role}
    B -- Passenger --> DENY[Deny staff access]
    B -- Operator --> O1[Operator landing]
    B -- Admin --> A1[Admin landing]

    O1 --> T1[Manage trains]
    O1 --> BK1[View all bookings]
    A1 --> T1
    A1 --> BK1
    A1 --> U1[Manage users and roles]

    T1 --> T2[Create or update train]
    T2 --> T3[Enter required train fields]
    T3 --> T4[Capacity fixed at 100]
    T4 --> T5{Save accepted?}
    T5 -- Yes --> T6[Train saved]
    T5 -- No --> T7[Validation deferred]

    BK1 --> BK2[Display all bookings]
    U1 --> U2[Create user or change role]
    U2 --> U3{Role is Admin?}
    U3 -- Yes --> U4[Change accepted]
    U3 -- No --> DENY
```

**User actions:** sign in; manage trains; view bookings; manage roles if Admin.  
**System responses:** enforce roles; save permitted train changes; reject capacity changes; display all bookings.  
**Success states:** train saved, bookings visible, roles updated.  
**Error states:** passenger/operator unauthorized errors; capacity change rejected; validation rules deferred.

---

## 11. Deferred states summary

| ID | Deferred area | Source |
|---|---|---|
| DEF-001 | SSLCommerz failure/cancel/pending/unknown flows | AMB-002 |
| DEF-002 | Email delivery failure flow | AMB-003 |
| DEF-003 | Search validation and no-result presentation | AMB-004 |
| DEF-004 | Registration field validation | AMB-006 |
| DEF-005 | Booking reference format | AMB-007 |
| DEF-006 | Duplicate submission product behavior | AMB-008 |
| DEF-007 | Initial Admin provisioning | AMB-009 |
| DEF-008 | Support path for issues | AMB-010 |
| DEF-009 | Performance, uptime, accessibility, device, retention, audit | AMB-011 |
| DEF-010 | Name, train-field, and money formatting | AMB-012 |
| DEF-011 | In-app refund tracking/admin exception view | AMB-013 |
| DEF-012 | Seat hold, automatic refund, cancellation, waitlist | Product decision / future scope |
| DEF-013 | Route topology, stops, segments, coaches, seat identity | DCON-001–DCON-005 |
