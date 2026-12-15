# Screen Specifications — Railway Ticket Booking System

**Version:** Screen Specifications v2.0  
**Status:** Approved baseline  
**Sources:** `docs/requirements/SRS.md` v2.0, `docs/domain/DOMAIN_MODEL.md` v2.0, `docs/design/USER_FLOWS.md` v2.0  
**Scope note:** These are conceptual screen specifications. They define purpose, content, actions, and states only. No UI implementation or component code is prescribed. shadcn is the approved component source for later implementation.

---

## 1. Screen inventory

| ID | Screen / state | Audience | Purpose |
|---|---|---|---|
| SCR-001 | Search Entry | Guest, Passenger, Operator, Admin | Enter train search criteria |
| SCR-002 | Search Results | Guest, authenticated users | Review matching trains |
| SCR-003 | Train Details and Availability | Guest, authenticated users | Review selected train before booking |
| SCR-004 | Sign In | Guest, existing users | Authenticate and route by role |
| SCR-005 | Passenger Registration | Guest | Create passenger account |
| SCR-006 | Passenger Information and Payment Review | Passenger | Select quantity and enter names |
| SCR-007 | Payment Handoff | Passenger | Move to SSLCommerz payment |
| SCR-008 | Booking Confirmation | Passenger | Show confirmed booking outcome |
| SCR-009 | Refund Notice | Passenger | Show approved message when payment succeeds but tickets are unavailable |
| SCR-010 | Booking History | Passenger | List own confirmed bookings |
| SCR-011 | Booking Detail / Ticket | Passenger | Show one confirmed booking |
| SCR-012 | Cancellation Unavailable State | Passenger | Represent absence of cancellation in MVP |
| SCR-013 | Staff Landing | Admin, Operator | Role-appropriate staff entry |
| SCR-014 | Train List | Admin, Operator | Review trains |
| SCR-015 | Train Create / Edit | Admin, Operator | Manage train schedule and fare |
| SCR-016 | Booking Administration | Admin, Operator | View all bookings |
| SCR-017 | User and Role Management | Admin only | Create users and change roles |

---

## 2. Navigation map

```mermaid
flowchart LR
    SCR001[SCR-001 Search Entry] --> SCR002[SCR-002 Search Results]
    SCR002 --> SCR003[SCR-003 Train Details]
    SCR003 --> SCR004[SCR-004 Sign In]
    SCR004 --> SCR005[SCR-005 Registration]
    SCR004 --> SCR006[SCR-006 Passenger Info]
    SCR005 --> SCR006
    SCR006 --> SCR007[SCR-007 Payment Handoff]
    SCR007 --> SCR008[SCR-008 Booking Confirmation]
    SCR007 --> SCR009[SCR-009 Refund Notice]
    SCR008 --> SCR010[SCR-010 Booking History]
    SCR010 --> SCR011[SCR-011 Booking Detail]
    SCR011 --> SCR012[SCR-012 Cancellation Unavailable]

    SCR004 --> SCR013[SCR-013 Staff Landing]
    SCR013 --> SCR014[SCR-014 Train List]
    SCR013 --> SCR016[SCR-016 Booking Administration]
    SCR013 --> SCR017[SCR-017 User and Role Management]
    SCR014 --> SCR015[SCR-015 Train Create / Edit]
```

---

## 3. Passenger screens

### SCR-001 — Search Entry

| Attribute | Specification |
|---|---|
| Purpose | Allow a user to search trains by origin, destination, and departure date. |
| Audience | Guest, Passenger, Operator, Admin |
| Entry points | Site entry, home navigation |
| Primary content | Search criteria for origin, destination, and departure date. |
| User actions | Enter criteria; submit search. |
| System response | Displays matching trains on SCR-002. |
| Success state | Valid criteria submitted and results displayed. |
| Error states | Invalid date, no results, identical origin/destination, and sorting deferred under AMB-004. |

### SCR-002 — Search Results

| Attribute | Specification |
|---|---|
| Purpose | Show matching trains and enough information to choose one. |
| Audience | Guest and authenticated users |
| Entry points | SCR-001 |
| Primary content | Train name/number, origin, destination, departure time, arrival time, fare in BDT, remaining seats. |
| User actions | Select a train; return to search criteria. |
| System response | Opens SCR-003. |
| Success state | Matching trains displayed. |
| Error states | No-result presentation deferred under AMB-004. |
| Data rules | Times use Bangladesh timezone. Remaining seats are advisory before payment. |

### SCR-003 — Train Details and Availability

| Attribute | Specification |
|---|---|
| Purpose | Let the user review the selected train before continuing. |
| Audience | Guest and authenticated users |
| Entry points | SCR-002 |
| Primary content | Train name/number, origin, destination, departure time, arrival time, fare, remaining seats. |
| User actions | Continue to booking; sign in if guest; return to results. |
| System response | Authenticated passenger proceeds to SCR-006; guest proceeds to SCR-004. |
| Success state | Train details displayed. |
| Error states | Date occurrence identity deferred under DAMB-001. |
| Data rules | No seat class, seat number, coach, or seat map is shown. Availability is not held. |

### SCR-004 — Sign In

| Attribute | Specification |
|---|---|
| Purpose | Authenticate an existing user and route by role. |
| Audience | Guest and existing users |
| Entry points | Booking continuation, staff entry, history access |
| Primary content | Credential inputs; exact field rules deferred under AMB-006. |
| User actions | Provide credentials; submit; navigate to registration. |
| System response | Establishes signed-in state and routes by role. |
| Success state | Passenger passenger flow; Admin/Operator SCR-013. |
| Error states | Invalid credentials deny access; exact message deferred. |

### SCR-005 — Passenger Registration

| Attribute | Specification |
|---|---|
| Purpose | Create a passenger account. |
| Audience | Guest |
| Entry points | SCR-004 |
| Primary content | Passenger account fields including email. Exact field set deferred under AMB-006. |
| User actions | Provide fields; submit. |
| System response | Creates passenger account and signs user in. |
| Success state | Passenger can continue booking. |
| Error states | Registration rejection defined only as access not granted. |

### SCR-006 — Passenger Information and Payment Review

| Attribute | Specification |
|---|---|
| Purpose | Capture ticket quantity and one name per ticket before payment. |
| Audience | Passenger |
| Entry points | SCR-003, SCR-004, SCR-005 |
| Primary content | Train summary, quantity, one name field per ticket, fare summary in BDT. |
| User actions | Select quantity; enter names; review; continue to payment. |
| System response | Validates quantity and name count. |
| Success state | Valid booking details submitted to payment. |
| Error states | Quantity above displayed remaining seats rejected; name count mismatch rejected; formatting deferred under AMB-012. |
| Data rules | No hold is created. Displayed availability is advisory. |

### SCR-007 — Payment Handoff

| Attribute | Specification |
|---|---|
| Purpose | Move the passenger to SSLCommerz payment. |
| Audience | Passenger |
| Entry points | SCR-006 |
| Primary content | Booking summary and indication that payment is handled by SSLCommerz. |
| User actions | Proceed to payment; return after provider handoff. |
| System response | Redirects to SSLCommerz. No card details are collected directly. |
| Success states | Payment success leads to availability check and SCR-008 or SCR-009. |
| Error states | Failure/cancel/pending/unknown status flows deferred under AMB-002. |

### SCR-008 — Booking Confirmation

| Attribute | Specification |
|---|---|
| Purpose | Show that the booking is confirmed. |
| Audience | Passenger |
| Entry points | SCR-007 after success plus available seats |
| Primary content | Booking reference, train details, passenger names, total paid, confirmation status. |
| User actions | View booking; continue to history. |
| System response | Confirmed booking is shown and confirmation email is generated. |
| Success state | Passenger has a confirmed ticket summary. |
| Error states | Email delivery failure deferred under AMB-003; reference format deferred under AMB-007. |

### SCR-009 — Refund Notice

| Attribute | Specification |
|---|---|
| Purpose | Inform passenger that payment succeeded but tickets are no longer available. |
| Audience | Passenger |
| Entry points | SCR-007 after payment success but insufficient availability |
| Primary content | Exact approved message. |
| User actions | Read the message. |
| System response | No booking is confirmed; no automatic refund is initiated. |
| Success state | Passenger is informed of manual refund promise. |
| Error states | In-app refund tracking/admin exception view deferred under AMB-013. |
| Required message | “Ticket is not available anymore. Your money will be refunded in 48 hours.” |

### SCR-010 — Booking History

| Attribute | Specification |
|---|---|
| Purpose | Let a passenger list their own confirmed bookings. |
| Audience | Passenger |
| Entry points | Account navigation, SCR-008 |
| Primary content | Booking reference, train details, passenger names, total paid, confirmation status. |
| User actions | Select a booking. |
| System response | Opens SCR-011. |
| Success state | Own confirmed bookings displayed. |
| Error states | Other passenger access denied; empty state deferred. |

### SCR-011 — Booking Detail / Ticket

| Attribute | Specification |
|---|---|
| Purpose | Show one confirmed booking as ticket proof. |
| Audience | Passenger |
| Entry points | SCR-010, SCR-008 |
| Primary content | Booking reference, train details, passenger names, total paid, confirmation status. |
| User actions | Return to history. |
| System response | Displays ticket information matching the confirmed booking. |
| Success state | Passenger can review ticket details. |
| Error states | Unauthorized access denied; ticket number format deferred under AMB-007. |
| Data rules | No seat number, coach, class, cancellation, refund workflow, or waitlist action is shown. |

### SCR-012 — Cancellation Unavailable State

| Attribute | Specification |
|---|---|
| Purpose | Represent that cancellation is not available in MVP. |
| Audience | Passenger |
| Entry points | Attempted cancellation path |
| Primary content | Capability-unavailable state only. |
| User actions | No cancellation action is offered. |
| System response | Booking remains confirmed; no refund workflow or waitlist is created. |
| Success state | No cancellation occurs. |
| Error states | Cancel/refund/waitlist attempts unavailable. |
| Data rules | No dedicated cancellation screen exists in MVP. |

---

## 4. Staff screens

### SCR-013 — Staff Landing

| Attribute | Specification |
|---|---|
| Purpose | Provide role-appropriate staff entry. |
| Audience | Admin, Operator |
| Entry points | SCR-004 after staff sign-in |
| Primary content | Links to permitted administration areas. |
| User actions | Open train list; view bookings; manage users/roles if Admin. |
| System response | Enforces role permissions. |
| Success state | Staff member reaches permitted area. |
| Error states | Passenger access denied; Operator user/role access denied. |

### SCR-014 — Train List

| Attribute | Specification |
|---|---|
| Purpose | Review existing trains. |
| Audience | Admin, Operator |
| Entry points | SCR-013 |
| Primary content | Train name/number, origin, destination, departure time, arrival time, fare, capacity 100. |
| User actions | Create train; edit train. |
| System response | Opens SCR-015. |
| Success state | Train list displayed. |
| Error states | Passenger access denied. |

### SCR-015 — Train Create / Edit

| Attribute | Specification |
|---|---|
| Purpose | Create or update train schedule and fare. |
| Audience | Admin, Operator |
| Entry points | SCR-014 |
| Primary content | Train name/number, origin, destination, departure time, arrival time, fare; capacity shown as fixed 100. |
| User actions | Create train; update schedule/fare; attempt capacity change; save. |
| System response | Saves permitted changes; rejects capacity change. |
| Success state | Train created or updated. |
| Error states | Capacity change rejected; field validation deferred under AMB-012. |

### SCR-016 — Booking Administration

| Attribute | Specification |
|---|---|
| Purpose | Let staff view all bookings. |
| Audience | Admin, Operator |
| Entry points | SCR-013 |
| Primary content | Booking reference, train details, passenger names, total paid, confirmation status. |
| User actions | Review bookings. |
| System response | Displays all bookings to permitted staff. |
| Success state | Staff can review booking records. |
| Error states | Passenger access denied. |
| Data rules | No in-app refund exception list is defined in MVP. |

### SCR-017 — User and Role Management

| Attribute | Specification |
|---|---|
| Purpose | Let Admin create users and change roles. |
| Audience | Admin only |
| Entry points | SCR-013 |
| Primary content | Users and roles: Passenger, Operator, Admin. |
| User actions | Create user; change role. |
| System response | Applies role changes. |
| Success state | User created or role changed. |
| Error states | Operator/Passenger denied; user field rules deferred under AMB-006; initial Admin provisioning deferred under AMB-009. |

---

## 5. Deferred screen behavior

| ID | Deferred screen behavior | Source |
|---|---|---|
| SDEF-001 | No-result search screen content | AMB-004 |
| SDEF-002 | Search validation and sorting behavior | AMB-004 |
| SDEF-003 | Payment failure/cancel/pending/unknown screens | AMB-002 |
| SDEF-004 | Email delivery failure screen | AMB-003 |
| SDEF-005 | Booking reference and ticket number display format | AMB-007 |
| SDEF-006 | Duplicate submission handling screens | AMB-008 |
| SDEF-007 | Support/contact screen | AMB-010 |
| SDEF-008 | Empty booking history screen | No approved requirement |
| SDEF-009 | In-app refund tracking/admin exception screen | AMB-013 |
| SDEF-010 | Seat hold screens/timer | Future version |
| SDEF-011 | Route map, stop list, journey segment, coach, or seat map screens | DCON-001–DCON-005 |
| SDEF-012 | Cancellation/refund workflow screens | Future version |
