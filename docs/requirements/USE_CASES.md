# Use Cases — Railway Ticket Booking System

**Version:** Use Cases v1.0  
**Status:** Derived from the approved v2 product and requirements baselines  
**Sources:** `docs/product/PRODUCT_DISCOVERY.md` v2.0, `docs/requirements/SRS.md` v2.0, `docs/domain/DOMAIN_MODEL.md` v2.0, `docs/domain/BUSINESS_RULES.md` v2.0, `docs/design/USER_FLOWS.md` v2.0, `docs/architecture/SYSTEM_ARCHITECTURE.md` v2.0  
**Scope note:** This document defines product-level use cases only. It does not define API endpoints, database collections, UI components, or application code.

---

## 1. Interpretation rules

1. The approved v2 decisions are authoritative: no seat hold, advisory pre-payment availability, authoritative availability at payment success, no automatic refund, no cancellation, no refund workflow, no waitlist, no seat identity, and no seat class.
2. Guest is an **access state**, not a role. Only `PASSENGER`, `OPERATOR`, and `ADMIN` are roles.
3. A supporting actor may be an external system approved by the architecture or an internal product capability that participates in the use case.
4. Where the approved baseline defers a rule, this document records the gap. It does not invent a user flow, validation rule, status message, or notification.
5. “Selection” in MVP means selecting one train by origin, destination, and departure date, then choosing ticket quantity and names. It does **not** mean selecting a coach, seat, segment, stop, or connecting journey.

---

## 2. Actor inventory

| Actor ID | Actor | Type | Description | Approved basis |
|---|---|---|---|---|
| ACT-001 | Guest | Human access state | Unauthenticated visitor. May search but may not book or view bookings. | SRS ROLE access context, PERM-001–003 |
| ACT-002 | Passenger | Human role | External user who searches, books, pays, and views own bookings. | ROLE-001, BR-001 |
| ACT-003 | Operator | Human role | Staff user who manages trains and views all bookings. | ROLE-002, BR-009, BR-010 |
| ACT-004 | Admin / Administrator | Human role | Staff user who manages users/roles, trains, and views all bookings. | ROLE-003, BR-008 |
| ACT-005 | SSLCommerz | External supporting system | Hosted payment provider. Receives payment handoff and sends provider-reported payment outcomes/callbacks. | CON-008, FR-014, AD-008 |
| ACT-006 | Email Provider | External supporting system | Sends the confirmation email after a booking is confirmed. | FR-017, ADR-0007 |
| ACT-007 | Authentication and Role Subsystem | Internal supporting system | Establishes sessions and supplies server-owned role data. | AD-007, FR-001, FR-002, FR-025 |
| ACT-008 | Catalog and Availability Subsystem | Internal supporting system | Supplies train/search data and current remaining-seat information. | FR-005–FR-009, FR-011 |
| ACT-009 | Booking and Payment Subsystem | Internal supporting system | Owns booking state transitions, confirmation decisions, and payment-outcome processing. | FR-009–FR-016, FR-030 |
| ACT-010 | Manual Refund Processor | Outside-application actor | Handles paid-but-unconfirmed refunds manually outside the product. No in-app workflow or tracking is defined. | FR-032, CON-013, ADR-0008 |

### Explicit non-actors and non-capabilities

- Named passengers for whom tickets are bought are **data subjects** described by passenger names; they are not interactive system actors.
- Stations, coaches, seats, intermediate stops, journey segments, holds, refunds, tickets with separate identities, and waitlists are **not actors** and are not MVP capabilities.
- Initial Admin provisioning is an operational bootstrap concern deferred under AMB-009; it is not a product use case.

---

## 3. Use case inventory

| UC ID | Use case | Primary actor | Supporting actors | Related FRs |
|---|---|---|---|---|
| UC-001 | Register a Passenger Account | Guest | Authentication and Role Subsystem | FR-001 |
| UC-002 | Log In and Route by Role | Guest / registered user | Authentication and Role Subsystem | FR-002 |
| UC-003 | Search Trains by Origin, Destination, and Date | Guest or authenticated user | Catalog and Availability Subsystem | FR-003, FR-005, FR-006, FR-007, FR-008 |
| UC-004 | Review Train Details and Advisory Availability | Guest or authenticated user | Catalog and Availability Subsystem | FR-006, FR-007, FR-008 |
| UC-005 | Submit Booking with Quantity and Named Tickets | Passenger | Catalog and Availability Subsystem, Booking and Payment Subsystem | FR-004, FR-009, FR-010, FR-029 |
| UC-006 | Pay Through SSLCommerz Hosted Checkout | Passenger | SSLCommerz, Booking and Payment Subsystem | FR-014 |
| UC-007 | Process Payment Success and Confirm Booking | SSLCommerz | Booking and Payment Subsystem, Catalog and Availability Subsystem, Passenger | FR-011, FR-012, FR-013, FR-015, FR-016 |
| UC-008 | Show Paid-But-Unconfirmed Refund Notice | Passenger | SSLCommerz, Booking and Payment Subsystem, Manual Refund Processor | FR-012, FR-030, FR-031, FR-032 |
| UC-009 | Send Confirmation Email | Passenger | Email Provider, Booking and Payment Subsystem | FR-017 |
| UC-010 | View Own Booking History and Detail | Passenger | Booking and Payment Subsystem | FR-004, FR-018, FR-019 |
| UC-011 | Create and Update Trains | Operator / Admin | Catalog and Availability Subsystem | FR-020, FR-021, FR-022 |
| UC-012 | View All Bookings | Operator / Admin | Booking and Payment Subsystem | FR-023 |
| UC-013 | Create Users and Change Roles | Admin | Authentication and Role Subsystem | FR-024 |
| UC-014 | Enforce Server-Side Authorization Across Capabilities | Any actor | Authentication and Role Subsystem | FR-004, FR-025 |
| UC-015 | Deny Unsupported MVP Capabilities | Passenger / Operator / Admin / Guest | Booking and Payment Subsystem | FR-026, FR-027, FR-028, FR-029, FR-031, FR-032 |

---

## 4. Detailed use cases

### UC-001 — Register a Passenger Account

**Primary actor:** Guest (ACT-001)  
**Supporting actors:** Authentication and Role Subsystem (ACT-007)  
**Preconditions:** The actor has no valid authenticated session. The registration field set is the approved contract currently in force; exact field validation is deferred under AMB-006.  
**Trigger:** The Guest chooses passenger registration and submits account details.

**Main success scenario:**

1. The Guest provides the required account details.
2. The system creates a passenger account.
3. The system assigns the `PASSENGER` role server-side.
4. The Guest obtains an authenticated passenger session and can continue to booking.

**Alternative flows:**

- A1 — The Guest registers from the booking continuation path; after success, the Guest returns to the selected train/booking flow.
- A2 — Staff accounts are not created through Guest registration; they are created by an Admin in UC-013.

**Exception flows:**

- E1 — Registration input is rejected. The system does not grant access. Exact validation rules and messages are deferred under AMB-006.
- E2 — A client attempts to supply a role. Client-supplied roles are not accepted; only the server-assigned passenger role applies.

**Postconditions:**

- A passenger account exists with a server-owned `PASSENGER` role.
- No staff role is granted through self-registration.

**Related requirements:** FR-001, PERM-002, ROLE-001, CON-010; deferred: AMB-006.

---

### UC-002 — Log In and Route by Role

**Primary actor:** Guest or registered user (ACT-001–004)  
**Supporting actors:** Authentication and Role Subsystem (ACT-007)  
**Preconditions:** A registered account exists.  
**Trigger:** The actor submits valid credentials.

**Main success scenario:**

1. The actor enters credentials.
2. The system validates the credentials server-side.
3. The system establishes a session.
4. The system reads the role from the persisted account record.
5. The actor is routed to the area appropriate to the role: passenger booking flow, operator staff area, or admin staff area.

**Alternative flows:**

- A1 — A Passenger signs in from a train-details screen and returns to booking continuation.
- A2 — An Operator or Admin signs in from a staff entry point and opens the permitted staff area.

**Exception flows:**

- E1 — Credentials are invalid. No session is established and access is denied. Exact error wording is not defined in the approved baseline.
- E2 — The actor supplies role information during login. Role is not trusted from the client.

**Postconditions:**

- A valid session exists with server-derived role.
- Capability checks in UC-014 use the persisted role.

**Related requirements:** FR-002, PERM-003, ROLE-001–003; deferred: exact sign-in error presentation.

---

### UC-003 — Search Trains by Origin, Destination, and Date

**Primary actor:** Guest or authenticated user (ACT-001–004)  
**Supporting actors:** Catalog and Availability Subsystem (ACT-008)  
**Preconditions:** None. Login is not required.  
**Trigger:** The actor submits origin, destination, and departure date.

**Main success scenario:**

1. The actor provides origin, destination, and departure date.
2. The system evaluates those search criteria.
3. The system displays matching trains.
4. Each result shows train name/number, origin, destination, departure time, arrival time, fare, and remaining seats.
5. Times are displayed in Bangladesh timezone and fares are displayed in BDT.

**Alternative flows:**

- A1 — The actor selects a result and proceeds to UC-004.
- A2 — An authenticated user performs the same public search; role does not change search results.

**Exception flows:**

- E1 — No trains match. Final presentation behavior is deferred under AMB-004.
- E2 — Date, origin/destination, sort, or date-range inputs require validation not yet defined. Behavior is deferred under AMB-004.
- E3 — Identical origin and destination are submitted. Result semantics are deferred under AMB-004.

**Postconditions:**

- Matching train data has been displayed.
- No booking, hold, reservation, or capacity change has been created.

**Related requirements:** FR-003, FR-005, FR-006, FR-007, FR-008, PERM-001, BR-001; deferred: AMB-004, DAMB-001.

---

### UC-004 — Review Train Details and Advisory Availability

**Primary actor:** Guest or authenticated user (ACT-001–004)  
**Supporting actors:** Catalog and Availability Subsystem (ACT-008)  
**Preconditions:** A train result exists and has been selected.  
**Trigger:** The actor opens train details from search results.

**Main success scenario:**

1. The system displays the selected train's name/number, origin, destination, departure time, arrival time, fare, and remaining seats.
2. The system displays train times in Bangladesh timezone and fare in BDT.
3. The system presents remaining seats as advisory before payment.
4. The actor reviews the single-train selection.
5. If the actor is an authenticated Passenger, the actor continues to UC-005.
6. If the actor is a Guest, the system requires authentication before booking.

**Alternative flows:**

- A1 — The actor returns to search results without booking.
- A2 — An authenticated Passenger continues with the same selected train after signing in.

**Exception flows:**

- E1 — The selected train no longer represents an approved dated-service occurrence. The Train-versus-dated-service ambiguity remains unresolved under DAMB-001; no dated-service lifecycle is invented here.
- E2 — The actor attempts to select a seat, coach, class, intermediate stop, segment, or connecting journey. Those capabilities do not exist in MVP.

**Postconditions:**

- The actor has reviewed one selected train.
- Remaining seats are understood as advisory, not reserved.
- No hold, reservation, seat assignment, or capacity change exists.

**Related requirements:** FR-006, FR-007, FR-008, FR-027, PERM-001; deferred: AMB-004, DAMB-001, DCON-001–DCON-005.

---

### UC-005 — Submit Booking with Quantity and Named Tickets

**Primary actor:** Passenger (ACT-002)  
**Supporting actors:** Catalog and Availability Subsystem (ACT-008), Booking and Payment Subsystem (ACT-009)  
**Preconditions:** The Passenger is authenticated. A train has been selected. Displayed remaining seats are greater than zero.  
**Trigger:** The Passenger submits ticket quantity and passenger names.

**Main success scenario:**

1. The Passenger selects a ticket quantity between 1 and the displayed remaining seats.
2. The Passenger provides one passenger name for each selected ticket.
3. The system verifies that the name count equals the ticket quantity.
4. The system accepts the booking request for payment.
5. The system proceeds to UC-006.
6. No seat is held and no confirmed count is changed.

**Alternative flows:**

- A1 — The Passenger is buying tickets for other named people. The same one-name-per-ticket rule applies.
- A2 — The Passenger has prior bookings. No per-person ticket limit is applied; quantity is constrained only by remaining seats.

**Exception flows:**

- E1 — Quantity is less than 1 or greater than displayed remaining seats. The booking is rejected before payment.
- E2 — Name count does not equal quantity. The booking cannot be submitted until the counts match.
- E3 — A Guest, Operator, or Admin attempts to submit the booking. The attempt is denied through UC-014.
- E4 — Duplicate or repeated submissions occur. Product behavior is deferred under AMB-008; technical idempotency is required by the approved architecture but does not create a new MVP product flow.
- E5 — Name validation beyond presence/count is undefined and deferred under AMB-012.

**Postconditions:**

- A pending payment-stage booking request exists with the selected train, quantity, and names.
- No booking reference exists.
- No confirmed ticket exists.
- No seat hold, reservation, or seat identity exists.
- No confirmation email is sent.

**Related requirements:** FR-004, FR-009, FR-010, FR-029, PERM-004, BINV-003–BINV-007; deferred: AMB-008, AMB-012.

---

### UC-006 — Pay Through SSLCommerz Hosted Checkout

**Primary actor:** Passenger (ACT-002)  
**Supporting actors:** SSLCommerz (ACT-005), Booking and Payment Subsystem (ACT-009)  
**Preconditions:** A valid pending booking request exists. Fare is expressed in BDT.  
**Trigger:** The Passenger proceeds to payment.

**Main success scenario:**

1. The system hands the payment off to SSLCommerz hosted checkout.
2. The Passenger selects a payment method enabled on the SSLCommerz account.
3. The Passenger completes payment on SSLCommerz.
4. SSLCommerz reports payment success to the system.
5. The success outcome triggers UC-007.

**Alternative flows:**

- A1 — The booking is initiated from a saved selected train after login/registration.
- A2 — SSLCommerz provides payment outcome through callback or IPN; both are treated as provider notifications to the same product outcome.

**Exception flows:**

- E1 — Payment fails, is cancelled, stays pending, or returns an unknown status. No confirmed booking is created. Exact user-facing behavior is deferred under AMB-002 and EX-008.
- E2 — The Passenger abandons checkout before provider success. No confirmed booking is created; no additional MVP behavior is defined.
- E3 — Our applications do not collect card details directly. Direct card processing is out of scope.

**Postconditions:**

- On provider-reported success, a verified payment-success outcome is available for UC-007.
- Before UC-007 completes, no confirmed ticket, booking reference, email, or capacity change exists.

**Related requirements:** FR-014, NFR-007, CON-008, BINV-025; deferred: AMB-002.

---

### UC-007 — Process Payment Success and Confirm Booking

**Primary actor:** SSLCommerz (ACT-005), acting through a verified provider notification  
**Supporting actors:** Booking and Payment Subsystem (ACT-009), Catalog and Availability Subsystem (ACT-008), Passenger (ACT-002) as beneficiary  
**Preconditions:** A verified provider-reported success exists for a pending booking. Current availability can be evaluated for the selected train.  
**Trigger:** SSLCommerz reports successful payment for the booking transaction.

**Main success scenario:**

1. The system accepts the verified provider-reported success.
2. The system re-checks current availability for the selected train.
3. The system compares the booking quantity with current remaining seats.
4. If sufficient seats remain, the system confirms the booking.
5. The system assigns a non-empty booking reference.
6. The system records the confirmed capacity consumption so confirmed tickets do not exceed 100.
7. The system triggers UC-009 for the confirmation email.

**Alternative flows:**

- A1 — Two or more passenger bookings succeed at nearly the same time. Each is evaluated against current availability at payment success; only requests that fit the then-current remaining seats are confirmed.
- A2 — The same verified provider success is delivered more than once. The booking is confirmed at most once; no second booking reference, capacity increment, or confirmation email is produced.
- A3 — A booking is already confirmed. It remains immutable and no further state change occurs.

**Exception flows:**

- E1 — Current availability is insufficient. The system does not confirm the booking and proceeds to UC-008.
- E2 — A provider notification is not verified. No payment-success business outcome is processed.
- E3 — Provider status is failure, cancellation, pending, or unknown. No confirmation occurs; MVP user-facing behavior is deferred under AMB-002.
- E4 — Product handling of duplicate submissions beyond preventing duplicate confirmation is deferred under AMB-008.

**Postconditions:**

- Confirmed bookings have a non-empty booking reference and immutable confirmed status.
- Confirmed tickets for the train are at most 100.
- Confirmation email is requested for each confirmed booking.
- If availability was insufficient, the booking remains unconfirmed and UC-008 applies.

**Related requirements:** FR-011, FR-012, FR-013, FR-015, FR-016, NFR-001, NFR-008, BINV-002, BINV-006, BINV-008–BINV-013; deferred: AMB-002, AMB-008.

---

### UC-008 — Show Paid-But-Unconfirmed Refund Notice

**Primary actor:** Passenger (ACT-002)  
**Supporting actors:** SSLCommerz (ACT-005), Booking and Payment Subsystem (ACT-009), Manual Refund Processor (ACT-010)  
**Preconditions:** Verified payment success was received. Current availability is insufficient for the booking quantity. The booking has not been confirmed.  
**Trigger:** The payment-success availability check determines that seats are unavailable.

**Main success scenario:**

1. The system does not confirm the booking.
2. The system records the paid-but-unconfirmed outcome.
3. The system displays exactly: “Ticket is not available anymore. Your money will be refunded in 48 hours.”
4. The system issues no booking reference and no ticket.
5. The system does not initiate a refund.
6. Refund handling is performed manually outside the application.

**Alternative flows:**

- A1 — Availability becomes sufficient later. No automatic re-confirmation is defined in MVP.
- A2 — The Passenger reads the notice after returning from the provider. The approved message remains the only defined notice content.

**Exception flows:**

- E1 — Staff need to identify payments requiring manual refund. No in-app exception view or refund-tracking record is defined; this is deferred under AMB-013 and EX-012.
- E2 — A refund is initiated outside the application. The product does not model its state or outcome in MVP.

**Postconditions:**

- The booking is not confirmed.
- No ticket, reference, or confirmation email is produced.
- No automatic refund is initiated.
- The exact approved message has been displayed.
- Manual refund remains an external obligation.

**Related requirements:** FR-012, FR-030, FR-031, FR-032, NFR-009, NFR-010, CON-012, CON-013, BINV-010, BINV-011; deferred: AMB-013.

---

### UC-009 — Send Confirmation Email

**Primary actor:** Passenger (ACT-002), as the registered recipient  
**Supporting actors:** Email Provider (ACT-006), Booking and Payment Subsystem (ACT-009)  
**Preconditions:** A booking has been confirmed. The Passenger account has a registered email address.  
**Trigger:** The booking becomes CONFIRMED in UC-007.

**Main success scenario:**

1. The system generates confirmation content from the confirmed booking record.
2. The content includes booking reference, train details, passenger names, and total paid.
3. The system sends the email to the registered email address.

**Alternative flows:**

- A1 — The email is generated after either callback or IPN first produces the confirmed outcome; duplicate delivery does not produce a second confirmation email.

**Exception flows:**

- E1 — Email delivery fails. Retry and fallback behavior are deferred under AMB-003 and EX-009. The confirmed booking remains confirmed.
- E2 — No confirmed booking exists. No confirmation email is sent.

**Postconditions:**

- A confirmation email has been sent for the confirmed booking.
- Email content matches the confirmed booking record.

**Related requirements:** FR-017, NFR-006, CON-009, BINV-021, BINV-022; deferred: AMB-003.

---

### UC-010 — View Own Booking History and Detail

**Primary actor:** Passenger (ACT-002)  
**Supporting actors:** Booking and Payment Subsystem (ACT-009)  
**Preconditions:** The Passenger is authenticated. Confirmed bookings may exist for the account.  
**Trigger:** The Passenger opens booking history or a booking detail view.

**Main success scenario:**

1. The system identifies ownership from the authenticated session.
2. The system lists only the Passenger's own confirmed bookings.
3. Each record shows booking reference, train details, passenger names, total paid, and confirmation status.
4. The Passenger opens one booking detail.
5. The detail view shows the same confirmed booking data without seat class, seat number, or additional ticket identity.

**Alternative flows:**

- A1 — The Passenger opens history directly from the confirmation screen.
- A2 — The Passenger returns from detail to the history list.

**Exception flows:**

- E1 — The Passenger attempts to view another account's booking. Access is denied and no restricted booking data is shown.
- E2 — The Passenger has no confirmed bookings. Empty-history presentation is not defined in the approved baseline.
- E3 — The Passenger seeks cancellation, refund, or waitlist actions from history. Those capabilities are unavailable through UC-015.

**Postconditions:**

- Only the authenticated Passenger's confirmed bookings are displayed.
- No booking data is exposed to another Passenger.

**Related requirements:** FR-004, FR-018, FR-019, PERM-005, NFR-002, BINV-014; deferred: empty-state presentation, AMB-007 for ticket/reference format.

---

### UC-011 — Create and Update Trains

**Primary actor:** Operator or Admin (ACT-003–004)  
**Supporting actors:** Catalog and Availability Subsystem (ACT-008)  
**Preconditions:** The actor is authenticated with `OPERATOR` or `ADMIN` role.  
**Trigger:** Staff submit a new train or changes to an existing train.

**Main success scenario:**

1. For creation, the staff member provides train name/number, origin, destination, departure time, arrival time, and fare.
2. The system sets capacity to 100 at creation.
3. For update, the staff member changes only schedule fields and fare.
4. The system saves the permitted train data.
5. Displayed times remain in Bangladesh timezone and fares remain in BDT.

**Alternative flows:**

- A1 — An Admin performs the same train management action.
- A2 — Staff review the train list before creating or editing.

**Exception flows:**

- E1 — The request includes a capacity change. The change is rejected; capacity remains 100.
- E2 — A Passenger attempts to create or update a train. The attempt is denied through UC-014.
- E3 — Field formatting or validation beyond the approved field set is deferred under AMB-012.

**Postconditions:**

- The train exists or contains the permitted schedule/fare updates.
- Capacity is still 100.
- No booking, confirmed count, or passenger booking record is changed.

**Related requirements:** FR-020, FR-021, FR-022, FR-025, PERM-007, PERM-008, CON-001, CON-003, BINV-001, BINV-017; deferred: AMB-012.

---

### UC-012 — View All Bookings

**Primary actor:** Operator or Admin (ACT-003–004)  
**Supporting actors:** Booking and Payment Subsystem (ACT-009)  
**Preconditions:** The actor is authenticated with `OPERATOR` or `ADMIN` role.  
**Trigger:** Staff open booking administration.

**Main success scenario:**

1. The system verifies staff role.
2. The system displays all bookings to the staff member.
3. The staff member reviews booking information without modifying it.

**Alternative flows:**

- A1 — An Admin reviews all bookings with the same visibility as an Operator.

**Exception flows:**

- E1 — A Passenger attempts to view all bookings. Access is denied and no restricted data is shown.
- E2 — Staff attempt to edit, cancel, refund, or create a booking from this view. Those actions are unavailable through UC-015.
- E3 — No refund exception view exists; AMB-013 remains deferred.

**Postconditions:**

- Staff visibility has been provided.
- No booking has been modified.

**Related requirements:** FR-023, FR-025, PERM-006, PERM-010, BINV-015, BINV-018; deferred: AMB-013.

---

### UC-013 — Create Users and Change Roles

**Primary actor:** Admin (ACT-004)  
**Supporting actors:** Authentication and Role Subsystem (ACT-007)  
**Preconditions:** The actor is authenticated with `ADMIN` role. For a role change, the target user exists.  
**Trigger:** The Admin creates a user or changes a user's role.

**Main success scenario:**

1. The Admin submits a user creation request or selects an existing user.
2. For creation, the Admin provides the approved user fields and an allowed role.
3. For role change, the Admin selects one of `PASSENGER`, `OPERATOR`, or `ADMIN`.
4. The system applies the user creation or role change server-side.
5. Future permission checks use the updated persisted role.

**Alternative flows:**

- A1 — The Admin creates an Operator or Admin account; self-registration cannot do this.
- A2 — The Admin changes a user from staff role to Passenger or vice versa.

**Exception flows:**

- E1 — A Passenger or Operator attempts user/role management. Access is denied through UC-014.
- E2 — A role outside the three approved values is supplied. It is rejected; only three roles exist.
- E3 — Initial Admin provisioning is required operationally before launch but has no product use case and remains deferred under AMB-009.

**Postconditions:**

- The user exists or the user's role has changed.
- Role data remains server-owned.

**Related requirements:** FR-024, FR-025, PERM-009, CON-010, BINV-016; deferred: AMB-006, AMB-009.

---

### UC-014 — Enforce Server-Side Authorization Across Capabilities

**Primary actor:** Any actor: Guest, Passenger, Operator, or Admin (ACT-001–004)  
**Supporting actors:** Authentication and Role Subsystem (ACT-007)  
**Preconditions:** The actor attempts any capability governed by PERM-001 through PERM-013.  
**Trigger:** A capability request is made, including direct attempts to restricted data or staff actions.

**Main success scenario:**

1. The system determines the access state and, if authenticated, the persisted role.
2. The system checks the capability against the approved permission matrix.
3. The system allows only the capabilities marked permitted for that actor.
4. For Passenger-owned booking data, the system derives ownership from the authenticated session.
5. Any decision uses server-owned role data, not client-supplied claims.

**Alternative flows:**

- A1 — Guest searches trains; this is permitted.
- A2 — Passenger books and views own bookings; these are permitted.
- A3 — Operator/Admin manage trains and view all bookings; these are permitted.
- A4 — Admin manages users and roles; this is permitted.

**Exception flows:**

- E1 — An actor lacks the required permission. Access is denied and no restricted booking data is shown.
- E2 — A Passenger requests another Passenger's booking. The result is denied without revealing the other booking.
- E3 — Any actor attempts capacity change, manual booking creation/amendment, cancellation/refund workflow, waitlist, or automatic refund. The capability is unavailable.
- E4 — A client supplies a role value. It is not accepted as authority.

**Postconditions:**

- Every capability outcome matches PERM-001 through PERM-013.
- Restricted booking data is not exposed to unauthorized actors.

**Related requirements:** FR-004, FR-025, PERM-001–PERM-013, NFR-002, BINV-014, BINV-016–BINV-019, BINV-026.

---

### UC-015 — Deny Unsupported MVP Capabilities

**Primary actor:** Passenger, Operator, Admin, or Guest (ACT-001–004), depending on attempted capability  
**Supporting actors:** Booking and Payment Subsystem (ACT-009)  
**Preconditions:** The actor attempts a capability explicitly excluded from MVP.  
**Trigger:** The actor looks for or directly attempts an excluded capability.

**Main success scenario:**

1. The actor attempts an excluded capability.
2. The system does not provide that capability.
3. The system leaves the relevant train, booking, or capacity state unchanged.
4. Where an in-app unavailable state exists in the approved user flows, the actor sees that state; no new workflow is created.

**Alternative flows:**

- A1 — The actor discovers that the capability is absent rather than attempting a direct action.
- A2 — A future version adds one of these capabilities; that requires a revised product baseline and new use cases.

**Exception flows:**

- E1 — Cancellation is requested. No cancellation occurs; the booking remains confirmed.
- E2 — Refund workflow, automatic refund, or waitlist is requested. No such capability exists.
- E3 — Seat class, seat number, coach, segment, or connecting-journey selection is requested. No such capability exists.
- E4 — Staff attempt to manually create or amend a booking. The attempt is denied.
- E5 — A seat hold is requested or expected before payment. No hold is created or extended.
- E6 — Capacity change is requested. Capacity remains fixed at 100.

**Postconditions:**

- No cancellation, refund, waitlist, seat hold, seat identity, staff booking mutation, or capacity change occurs.
- Confirmed bookings remain immutable.
- Manual refund, if needed, remains outside the application.

**Related requirements:** FR-026, FR-027, FR-028, FR-029, FR-031, FR-032, PERM-008, PERM-010–PERM-013, NFR-005, NFR-010, CON-002, CON-004, CON-011, BINV-007, BINV-013, BINV-018–BINV-020; deferred: DRULE-001, DRULE-002, DRULE-004, DRULE-014.

---

## 5. Ambiguities and missing business rules

These items are intentionally not resolved as use case behavior.

| ID | Gap | Current approved treatment |
|---|---|---|
| AMB-002 | Mapping of SSLCommerz failure/cancel/pending/unknown statuses to user outcomes | Only provider-reported success has a defined effect. No failure-screen flow is invented. |
| AMB-003 | Confirmation email delivery failure handling | Email is sent after confirmation; failure is logged by architecture, but no retry/fallback product flow exists. |
| AMB-004 | Search validation, no-result presentation, identical origin/destination, date ranges, and final sorting | Search criteria exist, but outcome presentation and validation rules are deferred. |
| AMB-006 | Registration field validation | Registration exists; exact field rules are deferred. |
| AMB-007 | Booking reference format | Every confirmed booking has a reference; format is deferred. |
| AMB-008 | Duplicate submission product behavior | Technical idempotency is required; no new user-facing duplicate-submission flow is defined. |
| AMB-009 | Initial Admin provisioning | Operational bootstrap required before launch; no product use case. |
| AMB-010 | Support path for issues | No support UI or contact flow in MVP. |
| AMB-011 | Performance, uptime, accessibility, device support, retention, audit | No product behavior defined; not converted into use case steps. |
| AMB-012 | Formatting rules for names, train fields, and money | Currency and timezone are fixed; precise formats are deferred. |
| AMB-013 | Internal tracking for manual refunds | Refund notice exists; no in-app exception record or admin view. |
| DAMB-001 | Train template versus specific dated service | Departure date is accepted in search; occurrence identity/matching semantics remain unresolved. |
| DAMB-005 | Booking identity before confirmation | Pending booking exists as a workflow concept; no product-visible reference is defined. |
| DAMB-009 | Paid-but-unconfirmed tracking | Passenger notice exists; tracking remains outside the application. |
| DCON-001–DCON-005 | Full route topology, stops, journey segments, coaches, seats | Out of MVP; no journey/seat-selection use case is invented. |
| EX-011 | Duplicate booking submissions/repeated payment confirmations | Technical idempotency required; product behavior deferred. |
| EX-012 | Staff need to identify manual refunds | No in-app view; no workflow invented. |

---

## 6. Verification checklist

1. Every FR-001 through FR-032 appears in at least one use case.
2. Guest, Passenger, Operator, Admin, SSLCommerz, and Email Provider are represented.
3. Manual refund is represented only as an outside-application actor.
4. No use case creates a hold, reservation, seat identity, coach, segment, cancellation, refund workflow, waitlist, or automatic refund.
5. Availability before payment is always advisory; confirmation always depends on payment success plus a current availability check.
6. Authorization is server-side and role-derived in every restricted use case.
7. The exact refund message appears only in UC-008 and its linked acceptance criteria.
