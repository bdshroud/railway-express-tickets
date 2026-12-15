# Acceptance Criteria — Railway Ticket Booking System

**Version:** Acceptance Criteria v1.0  
**Status:** Derived from the approved v2 product, requirements, domain, and design baselines  
**Sources:** `docs/requirements/SRS.md` v2.0, `docs/requirements/USE_CASES.md` v1.0, `docs/domain/BUSINESS_RULES.md` v2.0, `docs/design/USER_FLOWS.md` v2.0  
**Scope note:** Criteria are product-level and implementation-independent. They describe observable behavior and must be mapped to tests later without writing application code.

---

## 1. Format and interpretation

- Every criterion uses **Given / When / Then**.
- Criteria assert observable product outcomes: created accounts, displayed fields, session state, booking status, reference assignment, capacity counts, email content, and explicit absence of excluded capabilities.
- Where the approved baseline defers a rule, no acceptance criterion is invented. Deferred items are listed in section 17.
- Exact visual design, message wording other than the approved refund notice, field formats, and error wording are deferred unless explicitly approved.

---

## 2. UC-001 — Register a Passenger Account

| AC ID | Given | When | Then | Linked requirements |
|---|---|---|---|---|
| AC-UC-001-01 | A Guest has no authenticated session and submits the currently approved registration fields. | The Guest submits passenger registration. | A passenger account is created, the account has server-assigned `PASSENGER` role, and the Guest obtains an authenticated passenger session. | FR-001, PERM-002 |
| AC-UC-001-02 | A registration submission includes a requested role such as `ADMIN` or `OPERATOR`. | The submission is processed. | No staff role is granted; the resulting account role is `PASSENGER` only. | FR-001, FR-025, CON-010 |

---

## 3. UC-002 — Log In and Route by Role

| AC ID | Given | When | Then | Linked requirements |
|---|---|---|---|---|
| AC-UC-002-01 | A registered account exists with role `PASSENGER`, `OPERATOR`, or `ADMIN`. | The user submits valid credentials. | A session is established and the role used for routing equals the persisted account role. | FR-002, PERM-003 |
| AC-UC-002-02 | Credentials are invalid or the account does not exist. | Login is attempted. | No session is established and access is denied; exact error wording is not asserted. | FR-002 |
| AC-UC-002-03 | An actor has no valid session. | The actor attempts to submit a booking or open passenger booking history. | The attempt is denied before booking data or booking-history data is shown. | FR-004, PERM-004, PERM-005 |

---

## 4. UC-003 — Search Trains by Origin, Destination, and Date

| AC ID | Given | When | Then | Linked requirements |
|---|---|---|---|---|
| AC-UC-003-01 | An actor is a Guest with no session. | The actor submits origin, destination, and departure date. | Matching trains are displayed and no login is required. | FR-003, FR-005, PERM-001 |
| AC-UC-003-02 | At least one train matches the submitted criteria. | Search results are displayed. | Every result includes train name/number, origin, destination, departure time, arrival time, fare, and remaining seats. | FR-006 |
| AC-UC-003-03 | A search result is displayed. | Train times are rendered. | Departure and arrival times are aligned with Bangladesh timezone. | FR-007, NFR-003 |
| AC-UC-003-04 | A search result is displayed. | Fare is rendered. | The fare is expressed in BDT. | FR-008, NFR-004 |

---

## 5. UC-004 — Review Train Details and Advisory Availability

| AC ID | Given | When | Then | Linked requirements |
|---|---|---|---|---|
| AC-UC-004-01 | A train result has been selected. | Train details are displayed. | The details show train name/number, origin, destination, departure time, arrival time, fare, and remaining seats, and remaining seats are marked advisory before payment. | FR-006, NFR-008 |
| AC-UC-004-02 | Train details are displayed. | Times and fare are rendered. | Times use Bangladesh timezone and fare uses BDT. | FR-007, FR-008, NFR-003, NFR-004 |
| AC-UC-004-03 | A Guest is reviewing train details. | The Guest chooses to continue to booking. | Authentication is required before booking can continue and no booking is created for the Guest. | FR-004, PERM-002, PERM-004 |
| AC-UC-004-04 | An authenticated Passenger continues from train details. | The Passenger selects the train for booking. | Exactly one selected train is carried into booking; no coach, seat, seat class, intermediate stop, journey segment, or connecting journey is selected. | FR-027, DCON-001–DCON-005 |
| AC-UC-004-05 | A train result has been selected. | The details screen is shown. | No seat-number field, seat-class field, coach field, or seat map is displayed. | FR-027, CON-004 |

---

## 6. UC-005 — Submit Booking with Quantity and Named Tickets

| AC ID | Given | When | Then | Linked requirements |
|---|---|---|---|---|
| AC-UC-005-01 | An authenticated Passenger sees remaining seats `R`, where `R > 0`. | The Passenger submits quantity `Q`, where `1 ≤ Q ≤ R`. | The booking request is accepted for payment. | FR-004, FR-009, PERM-004 |
| AC-UC-005-02 | Displayed remaining seats are `R`; submitted quantity is `Q < 1` or `Q > R`. | The Passenger submits the booking. | The booking is rejected before payment and no checkout, seat hold, or capacity change is created. | FR-009, BINV-003, EX-001, EX-002 |
| AC-UC-005-03 | Quantity `Q` is selected and the number of provided passenger names is not `Q`. | The Passenger submits the booking. | The booking cannot be submitted until the name count equals the ticket quantity. | FR-010, BINV-005, EX-003 |
| AC-UC-005-04 | A Passenger has existing bookings and remaining seats are sufficient. | The Passenger submits a new booking. | The submission is not rejected solely because of prior purchases; quantity is limited only by remaining seats. | FR-009, CON-005, BINV-004 |
| AC-UC-005-05 | A valid booking request has been accepted for payment. | The booking request is recorded. | Booking status is pending payment; no booking reference, confirmed ticket, confirmation email, seat hold, reservation, or confirmed-count change exists. | FR-015, FR-029, NFR-008, BINV-006, BINV-007 |

---

## 7. UC-006 — Pay Through SSLCommerz Hosted Checkout

| AC ID | Given | When | Then | Linked requirements |
|---|---|---|---|---|
| AC-UC-006-01 | A pending booking exists. | Payment is initiated. | Payment is routed to SSLCommerz hosted checkout and the product does not request card details directly from the Passenger. | FR-014, NFR-007, BINV-025 |
| AC-UC-006-02 | The SSLCommerz account has a defined set of enabled standard payment methods. | The hosted checkout is presented. | The available payment methods match that configured set. | FR-014, CON-008 |
| AC-UC-006-03 | SSLCommerz reports failure, cancellation, pending, or unknown status instead of success. | The outcome is received. | No booking is confirmed, no reference is assigned, no confirmation email is sent, and confirmed count is unchanged. Exact user-facing behavior is deferred. | FR-015, AMB-002, EX-008 |
| AC-UC-006-04 | The Passenger leaves checkout before provider-reported success. | No success notification is received. | No confirmed booking, reference, or capacity change exists. | FR-015, FR-029 |

---

## 8. UC-007 — Process Payment Success and Confirm Booking

| AC ID | Given | When | Then | Linked requirements |
|---|---|---|---|---|
| AC-UC-007-01 | A verified provider-reported success exists for a pending booking with quantity `Q`. | The success outcome is processed. | Current availability for the selected train is re-checked before any confirmation decision. | FR-011, NFR-008, BINV-008 |
| AC-UC-007-02 | Current remaining seats are at least `Q`. | The payment-success outcome is processed. | The booking becomes `CONFIRMED` only after both provider success and sufficient current availability. | FR-012, FR-015, BINV-009 |
| AC-UC-007-03 | A booking becomes `CONFIRMED`. | Confirmation completes. | The booking has a non-empty booking reference. | FR-016, BINV-012 |
| AC-UC-007-04 | A train has capacity 100, current confirmed tickets `C`, and booking quantity `Q ≤ 100 - C`. | Confirmation completes. | Confirmed tickets become `C + Q` and never exceed 100. | FR-013, NFR-001, BINV-002 |
| AC-UC-007-05 | One seat remains and two verified payment successes each request quantity 1 for the same train. | Both successes are processed concurrently. | Exactly one booking is confirmed; the other follows the paid-but-unconfirmed outcome; final confirmed tickets are 100 and never greater than 100. | FR-011, FR-012, FR-013, NFR-001 |
| AC-UC-007-06 | The same verified provider success notification is delivered twice. | Both deliveries are processed. | The booking is confirmed at most once; reference, confirmed count, and confirmation email are not duplicated. | FR-015, EX-011, AMB-008 |
| AC-UC-007-07 | A booking is already `CONFIRMED`. | Another success notification is processed. | The confirmed booking remains unchanged. | FR-015, NFR-005, BINV-013 |

---

## 9. UC-008 — Show Paid-But-Unconfirmed Refund Notice

| AC ID | Given | When | Then | Linked requirements |
|---|---|---|---|---|
| AC-UC-008-01 | Verified payment success exists and remaining seats are fewer than booking quantity `Q`. | Availability is re-checked at payment success. | The booking is not confirmed, no reference is assigned, no ticket is issued, no confirmation email is sent, and confirmed count is unchanged. | FR-012, FR-015, BINV-010 |
| AC-UC-008-02 | The paid-but-unconfirmed outcome has occurred. | The result is displayed to the Passenger. | The displayed message is exactly: `Ticket is not available anymore. Your money will be refunded in 48 hours.` | FR-030, NFR-009, CON-012, BINV-010 |
| AC-UC-008-03 | The paid-but-unconfirmed outcome has occurred. | Processing completes. | No refund is initiated by the system and no in-app refund workflow or refund status is created. | FR-031, FR-032, NFR-010, BINV-011 |
| AC-UC-008-04 | Staff need to identify a payment requiring manual refund. | Staff use the product. | No in-app exception view or internal refund-tracking capability is provided. | FR-032, AMB-013, EX-012 |

---

## 10. UC-009 — Send Confirmation Email

| AC ID | Given | When | Then | Linked requirements |
|---|---|---|---|---|
| AC-UC-009-01 | A booking is `CONFIRMED` and the Passenger has a registered email address. | Confirmation email is sent. | The recipient equals the registered email address on the Passenger account. | FR-017, BINV-022 |
| AC-UC-009-02 | A booking is `CONFIRMED`. | Confirmation email content is generated. | The email contains booking reference, train details, passenger names, and total paid. | FR-017 |
| AC-UC-009-03 | Confirmation email content and the confirmed booking record are compared. | Content is verified. | Booking reference, train details, passenger names, and total paid match the booking record. | NFR-006, BINV-021 |
| AC-UC-009-04 | A booking is pending payment or paid-but-unconfirmed. | Booking outcomes are processed. | No confirmation email is sent for that booking. | FR-017 |

---

## 11. UC-010 — View Own Booking History and Detail

| AC ID | Given | When | Then | Linked requirements |
|---|---|---|---|---|
| AC-UC-010-01 | An authenticated Passenger has confirmed bookings and another Passenger also has confirmed bookings. | The Passenger opens booking history. | Only bookings owned by the authenticated Passenger are listed. | FR-004, FR-018, PERM-005, BINV-014 |
| AC-UC-010-02 | A confirmed booking is displayed in history or detail. | Booking data is rendered. | Booking reference, train details, passenger names, total paid, and confirmation status are shown. | FR-019 |
| AC-UC-010-03 | An authenticated Passenger requests a booking owned by another Passenger. | The request is evaluated. | Access is denied and no restricted booking data is shown. | FR-025, NFR-002, PERM-005 |
| AC-UC-010-04 | A confirmed booking detail is displayed. | The Passenger reviews ticket information. | No seat number, coach, class, separate ticket number, cancellation action, refund action, or waitlist action is shown. | FR-027, FR-026, CON-004 |

---

## 12. UC-011 — Create and Update Trains

| AC ID | Given | When | Then | Linked requirements |
|---|---|---|---|---|
| AC-UC-011-01 | An authenticated Operator or Admin submits train name/number, origin, destination, departure time, arrival time, and fare. | Train creation is completed. | The train is created with capacity fixed at 100. | FR-020, FR-022, PERM-007, BINV-001 |
| AC-UC-011-02 | A train exists and an authenticated Operator or Admin changes only schedule fields or fare. | The update is saved. | The permitted changes are stored and capacity remains 100. | FR-021, FR-022, PERM-007, BINV-001 |
| AC-UC-011-03 | Any actor submits a capacity change for a train. | The change is evaluated. | The change is rejected and capacity remains 100. | FR-022, PERM-008, CON-001 |
| AC-UC-011-04 | An authenticated Passenger attempts to create or update a train. | The attempt is evaluated. | Access is denied. | FR-025, PERM-007, BINV-017 |
| AC-UC-011-05 | Train details are displayed after creation or update. | Times and fare are rendered. | Times are aligned with Bangladesh timezone and fare is expressed in BDT. | FR-007, FR-008, NFR-003, NFR-004 |

---

## 13. UC-012 — View All Bookings

| AC ID | Given | When | Then | Linked requirements |
|---|---|---|---|---|
| AC-UC-012-01 | An authenticated Operator or Admin opens booking administration. | All bookings are displayed. | Bookings across all Passengers are visible to the staff member. | FR-023, PERM-006, BINV-015 |
| AC-UC-012-02 | An authenticated Passenger attempts to open booking administration. | The attempt is evaluated. | Access is denied and no restricted booking data is shown. | FR-025, PERM-006, NFR-002 |
| AC-UC-012-03 | An authenticated Operator or Admin is viewing all bookings. | The staff member attempts to edit, cancel, refund, or create a booking from that view. | No such action is available and no booking is changed. | FR-028, FR-026, PERM-010, NFR-005 |

---

## 14. UC-013 — Create Users and Change Roles

| AC ID | Given | When | Then | Linked requirements |
|---|---|---|---|---|
| AC-UC-013-01 | An authenticated Admin creates a user with an allowed role. | User creation completes. | The user exists with `PASSENGER`, `OPERATOR`, or `ADMIN` role as submitted. | FR-024, PERM-009 |
| AC-UC-013-02 | An authenticated Admin selects an existing user and an allowed role. | Role change completes. | The user's role changes to the selected value and subsequent authorization uses the changed role. | FR-024, FR-025, PERM-009, BINV-016 |
| AC-UC-013-03 | An authenticated Operator or Passenger attempts user creation or role change. | The attempt is evaluated. | Access is denied. | FR-025, PERM-009, BINV-016 |
| AC-UC-013-04 | A role value outside `PASSENGER`, `OPERATOR`, and `ADMIN` is submitted. | The request is evaluated. | It is rejected and no role outside the three approved roles is assigned. | FR-024, CON-010 |

---

## 15. UC-014 — Enforce Server-Side Authorization Across Capabilities

| AC ID | Given | When | Then | Linked requirements |
|---|---|---|---|---|
| AC-UC-014-01 | PERM-001 through PERM-013 are represented as an actor/capability matrix. | Each actor type attempts each capability. | Access is granted only for matrix cells marked permitted and denied for all others. | FR-025, PERM-001–PERM-013, NFR-002 |
| AC-UC-014-02 | A request supplies a client-side role claim that differs from the persisted account role. | Authorization is evaluated. | The persisted server-owned role determines the decision. | FR-025, AD-007, ROLE-001–003 |
| AC-UC-014-03 | An authenticated Passenger requests a booking owned by a different user. | Ownership is evaluated. | The request is denied and no booking data from the other owner is shown. | FR-018, FR-025, BINV-014 |
| AC-UC-014-04 | Any actor attempts a capability marked unavailable to all roles, including capacity change, manual booking creation/amendment, cancellation/refund workflow, waitlist, or automatic refund. | The attempt is evaluated. | Access is denied and no restricted state or data is exposed. | FR-025, PERM-008, PERM-010–PERM-013, BINV-026 |

---

## 16. UC-015 — Deny Unsupported MVP Capabilities

| AC ID | Given | When | Then | Linked requirements |
|---|---|---|---|---|
| AC-UC-015-01 | A Passenger has a confirmed booking. | The Passenger attempts cancellation. | No cancellation occurs and the booking remains confirmed. | FR-026, NFR-005, BINV-013 |
| AC-UC-015-02 | Any actor attempts a refund workflow or waitlist action. | The attempt is evaluated. | No refund workflow or waitlist capability is provided and no state is created. | FR-026, PERM-011, PERM-012, BINV-019 |
| AC-UC-015-03 | A Passenger is completing booking details. | The Passenger attempts to select seat class, seat number, coach, segment, or connecting journey. | No such field or capability is available and no seat identity or journey segment is assigned. | FR-027, CON-004, BINV-020, DCON-001–DCON-005 |
| AC-UC-015-04 | An authenticated Operator or Admin attempts to manually create or amend a booking. | The attempt is evaluated. | The attempt is denied and no booking is created or changed. | FR-028, PERM-010, BINV-018 |
| AC-UC-015-05 | A valid Passenger booking request is submitted before payment. | Booking acceptance occurs. | No seat hold is created or extended. | FR-029, CON-002, BINV-007 |
| AC-UC-015-06 | A paid-but-unconfirmed outcome exists. | Processing completes. | No automatic refund is initiated by any actor or product flow. | FR-031, PERM-013, NFR-010, BINV-011 |
| AC-UC-015-07 | A manual refund is required outside the application. | The product is used to look for refund handling. | No in-product refund workflow or tracking record is provided; manual refund remains outside the application. | FR-032, CON-013, AMB-013 |

---

## 17. Deferred behaviors with no acceptance criterion

The following behaviors are explicitly deferred. No Given/When/Then criterion is defined because the approved baseline does not specify an observable outcome.

| Source | Deferred behavior | Reason no criterion exists |
|---|---|---|
| AMB-002 | Exact passenger-facing behavior for payment failure, cancellation, pending, or unknown status | Only provider-reported success has a defined effect. UC-006 AC-03 asserts absence of confirmation only. |
| AMB-003 | Email retry and fallback after delivery failure | Confirmation email sending is defined; failure handling is not. |
| AMB-004 | Zero-result presentation, invalid date handling, identical origin/destination result semantics, sorting details | Search criteria are defined; final validation and presentation are not. |
| AMB-006 | Registration field validation rules | Registration is defined; field-level rules are not. |
| AMB-007 | Booking reference format | Presence of a reference on confirmed bookings is defined; format is not. |
| AMB-008 | Product behavior for duplicate submissions and repeated confirmations | Technical idempotency is required; no user-facing product rule is defined. |
| AMB-009 | Initial Admin provisioning flow | Operational bootstrap is required, but no product flow exists. |
| AMB-010 | Support or contact path | No support UI is in MVP. |
| AMB-011 | Performance, uptime, accessibility, browser/device, retention, audit targets | Deferred NFRs; no product behavior specified. |
| AMB-012 | Formatting rules for names, train fields, and money | BDT and Bangladesh timezone are fixed; precise formats are not. |
| AMB-013 | Internal tracking and admin exception view for manual refunds | Refund notice is defined; tracking is outside the application. |
| DAMB-001 | Whether a train is a reusable template or a dated service | Search accepts a date; occurrence identity and matching semantics are unresolved. |
| DAMB-005 | Identity of a booking before confirmation | Pending booking is a workflow state; no product-visible identifier is defined. |
| DCON-001–DCON-005 | Route topology, stops, journey segments, coaches, seats | Explicitly outside MVP. |
| EX-009 | Email delivery failure user experience | Deferred with AMB-003. |
| EX-010 | Search no-result presentation | Deferred with AMB-004. |
| EX-011 | Duplicate submission product behavior | Only no-duplicate-confirmation invariant is testable. |
| EX-012 | Staff identification of manual refund cases | Deferred with AMB-013. |

---

## 18. Coverage checklist

1. Every UC-001 through UC-015 has at least one Given/When/Then acceptance criterion.
2. Every FR-001 through FR-032 appears in at least one acceptance criterion.
3. The exact refund message is asserted only in AC-UC-008-02.
4. Concurrency is asserted in AC-UC-007-05.
5. Authorization matrix coverage is asserted in AC-UC-014-01.
6. Explicit exclusions are asserted in UC-015 criteria.
7. Deferred items are not converted into invented acceptance criteria.
