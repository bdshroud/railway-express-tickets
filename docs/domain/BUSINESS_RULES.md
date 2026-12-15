# Business Rules — Railway Ticket Booking System

**Version:** Business Rules v2.0  
**Status:** Approved baseline  
**Source:** `docs/requirements/SRS.md` v2.0 and `docs/domain/DOMAIN_MODEL.md` v2.0  
**Scope note:** These are business rules only. No database tables, MongoDB collections, APIs, or technical implementations are defined.

---

## 1. Rule scope

This document captures enforceable MVP business invariants derived from the approved SRS.

Rules that depend on deferred ambiguities are not defined as MVP rules. They are listed in section 6 as future-version work.

---

## 2. Business invariants

| ID | Business invariant | Verification condition | SRS basis |
|---|---|---|---|
| BINV-001 | Train capacity is fixed at 100 seats. | A train is created with capacity 100; every attempt to change capacity is rejected. | FR-022, CON-001 |
| BINV-002 | Confirmed tickets for a train shall never exceed 100. | After any confirmation, confirmed ticket count for that train is ≤ 100. | FR-013, NFR-001 |
| BINV-003 | Ticket quantity shall be between 1 and displayed remaining seats. | A booking with quantity 0, negative quantity, or quantity greater than displayed remaining seats is rejected before payment. | FR-009 |
| BINV-004 | There is no per-person ticket limit. | A passenger is not rejected solely because of prior purchases. Quantity is constrained only by remaining seats. | CON-005 |
| BINV-005 | Each ticket shall have exactly one passenger name. | Booking is rejected unless name count equals ticket quantity. | FR-010 |
| BINV-006 | Displayed remaining seats are advisory, not guaranteed. | Confirmation never relies only on availability shown before payment. | NFR-008 |
| BINV-007 | No seat hold exists in MVP. | No booking flow creates or extends a seat hold. | FR-029, CON-002 |
| BINV-008 | Availability is checked when payment succeeds. | A successful payment outcome triggers a current availability check before confirmation. | FR-011 |
| BINV-009 | If availability is sufficient at payment success, the booking is confirmed. | Confirmation occurs only after success plus sufficient availability. | FR-012, FR-015 |
| BINV-010 | If availability is insufficient at payment success, the booking is not confirmed and the approved message is shown. | Message text exactly equals: “Ticket is not available anymore. Your money will be refunded in 48 hours.” | FR-030, NFR-009 |
| BINV-011 | No automatic refund exists in MVP. | No user flow or system behavior initiates a refund. Manual refund is outside the application. | FR-031, FR-032 |
| BINV-012 | Every confirmed booking shall have a booking reference. | All confirmed bookings show a non-empty booking reference. Format is deferred. | FR-016 |
| BINV-013 | Confirmed bookings shall be immutable in MVP. | No passenger or staff flow can edit, cancel, refund, or delete a confirmed booking. | NFR-005 |
| BINV-014 | A passenger shall view only their own bookings. | A passenger cannot see another account’s booking records. | FR-018 |
| BINV-015 | Operator and Admin shall view all bookings. | Operator/Admin booking views include all bookings. | FR-023 |
| BINV-016 | Only Admin shall manage users and roles. | Passenger and Operator attempts to create users or change roles are denied. | FR-024, FR-025 |
| BINV-017 | Operator and Admin may create and update train schedule fields and fare. | Passenger attempts to create or update trains are denied. | FR-020, FR-021 |
| BINV-018 | Staff shall not manually create or amend bookings. | No Operator or Admin flow can create or modify a booking. | FR-028 |
| BINV-019 | Cancellation, refund workflow, and waitlist are unavailable in MVP. | No user role has access to those capabilities. | FR-026 |
| BINV-020 | Seat class and seat number selection are unavailable in MVP. | Booking flow offers no class field and no seat-number field. | FR-027 |
| BINV-021 | Confirmation email shall match the confirmed booking. | Email reference, train details, names, and total paid match the booking record. | FR-017, NFR-006 |
| BINV-022 | Email shall be sent to the registered email address. | Confirmation email recipient equals the email on the passenger account. | FR-017 |
| BINV-023 | Train times shall be displayed in Bangladesh timezone. | Search, confirmation, email, and history show Bangladesh timezone times. | FR-007, NFR-003 |
| BINV-024 | Fares and paid amounts shall be displayed in BDT. | Search, checkout, email, and history show BDT amounts. | FR-008, NFR-004 |
| BINV-025 | Payment shall be made through SSLCommerz. | Booking flow does not collect card details directly and uses configured SSLCommerz methods. | FR-014, NFR-007 |
| BINV-026 | Role permissions shall be enforced for every capability. | Unauthorized access is denied and exposes no restricted booking data. | FR-025, NFR-002 |

---

## 3. Rule evaluation flow

```mermaid
flowchart TD
    START[Booking submission] --> R1{Authenticated Passenger?}
    R1 -- No --> DENY[Deny booking]
    R1 -- Yes --> R2{Quantity between 1 and displayed remaining seats?}
    R2 -- No --> REJECT1[Reject booking]
    R2 -- Yes --> R3{One name per ticket?}
    R3 -- No --> REJECT2[Reject booking]
    R3 -- Yes --> PAY[Proceed to SSLCommerz payment]
    PAY --> SUCCESS{Provider-reported success?}
    SUCCESS -- No --> DEFER1[Payment outcome flow deferred]
    SUCCESS -- Yes --> R4{Current availability sufficient?}
    R4 -- Yes --> CONFIRM[Confirm booking and assign reference]
    R4 -- No --> NOTICE[Show approved refund message]
    NOTICE --> MANUAL[Manual refund outside application]

    note right of DEFER1
      Failure, cancellation, pending, and
      unknown statuses are not defined for MVP.
    end note
```

---

## 4. Decision tables

### 4.1 Booking submission decisions

| Condition | Result |
|---|---|
| User is Guest | Booking denied; login required. |
| User is authenticated Passenger | Continue to booking validation. |
| User is Operator or Admin | Booking denied. |
| Quantity is less than 1 | Booking rejected. |
| Quantity exceeds displayed remaining seats | Booking rejected. |
| Passenger-name count does not equal ticket quantity | Booking rejected. |
| All booking validations pass | Payment begins. No hold is created. |

### 4.2 Payment-success decisions

| Condition | MVP result |
|---|---|
| Success received and current availability is sufficient | Booking confirmed; booking reference assigned. |
| Success received and current availability is insufficient | No booking confirmed; approved refund message shown. |
| Failure, cancellation, pending, or unknown status | Deferred to future version. |
| Duplicate success callback | Product behavior deferred; idempotency required technically. |
| Booking already confirmed | No change; confirmed booking is immutable. |

### 4.3 Role permission decisions

| Capability | Allowed roles | All others |
|---|---|---|
| Search trains | Guest, Passenger, Operator, Admin | Not applicable |
| Register passenger account | Guest | Denied |
| Book tickets | Passenger | Denied |
| View own bookings | Passenger | Denied |
| View all bookings | Operator, Admin | Denied |
| Create/update trains and fares | Operator, Admin | Denied |
| Change train capacity | None | Denied |
| Manage users and roles | Admin | Denied |
| Manually create/amend bookings | None | Denied |
| Cancel/refund workflow/waitlist | None | Denied |
| Automatic refund | None | Denied |

---

## 5. Derived definitions and undefined calculations

| Term | MVP definition | Undefined portion |
|---|---|---|
| Confirmed count | Number of tickets in confirmed bookings for a train. | None. |
| Remaining seats | `100 - confirmed tickets`. | Search validation and presentation behavior are deferred under AMB-004. |
| Total paid | Amount shown in booking history and confirmation email. | Exact calculation, rounding, and formatting are deferred under AMB-012. |
| Booking reference | Reference assigned to every confirmed booking. | Format is deferred under AMB-007. |
| Payment success | Provider-reported success that triggers availability check. | SSLCommerz status mapping is deferred under AMB-002. |
| Paid-unconfirmed | Payment succeeded but availability was insufficient. | Internal tracking is deferred under AMB-013. |
| Manual refund | Refund handled outside the application within the stated 48-hour promise. | No in-app workflow or record is defined. |
| Train occurrence | The thing selected by departure date during search. | Whether Train is a template or dated occurrence is deferred under DAMB-001. |

---

## 6. Deferred business rules

All deferred items are explicitly out of MVP scope and will be handled in a future version.

| ID | Deferred rule area | Source |
|---|---|---|
| DRULE-001 | 10-minute seat hold and expiry | FR-029, product decision |
| DRULE-002 | Automatic refund | FR-031, AMB-001 |
| DRULE-003 | In-app refund tracking/admin exception view | AMB-013 |
| DRULE-004 | SSLCommerz failure/cancel/pending/unknown status mapping | AMB-002 |
| DRULE-005 | Confirmation email retry and fallback | AMB-003 |
| DRULE-006 | Zero-result search, invalid dates, identical origin/destination, unusual date ranges | AMB-004 |
| DRULE-007 | Passenger registration field validation | AMB-006 |
| DRULE-008 | Booking reference format | AMB-007 |
| DRULE-009 | Product handling of duplicate submissions/repeated confirmations | AMB-008 |
| DRULE-010 | Initial Admin provisioning | AMB-009 |
| DRULE-011 | Support path for payment or booking issues | AMB-010 |
| DRULE-012 | Performance, uptime, accessibility, browser/device, retention, and audit rules | AMB-011 |
| DRULE-013 | Formatting rules for names, train fields, and money | AMB-012 |
| DRULE-014 | Route topology, intermediate stops, journey segments, coaches, and seat identity | DCON-001–DCON-005 |

---

## 7. Terminology used in business rules

| Term | Meaning |
|---|---|
| Displayed remaining seats | `100 - confirmed tickets` shown during search and booking review. It is advisory before payment. |
| Availability check | Current capacity check performed when payment succeeds. |
| Confirmed booking | Booking created only after payment success and sufficient current availability. |
| Paid-unconfirmed | Payment succeeded but no booking was confirmed because tickets were unavailable. |
| Refund notice | Exact approved message shown for paid-unconfirmed cases. |
| Manual refund | Refund handled outside the product; no automatic refund exists in MVP. |
| Immutable booking | Confirmed booking that cannot be edited, cancelled, refunded, or deleted in MVP. |
| Provider-reported success | Payment outcome that triggers the availability check. |
| Deferred rule | Rule explicitly out of MVP scope and reserved for a future version. |

No database tables or MongoDB collections are defined in this document.
