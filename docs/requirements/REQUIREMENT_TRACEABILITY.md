# Requirement Traceability — Railway Ticket Booking System

**Version:** Requirement Traceability v1.0  
**Status:** Derived from the approved v2 requirements baseline and the new use case and acceptance criteria documents  
**Sources:** `docs/requirements/SRS.md` v2.0, `docs/product/PRODUCT_DISCOVERY.md` v2.0, `docs/requirements/USE_CASES.md` v1.0, `docs/requirements/ACCEPTANCE_CRITERIA.md` v1.0  
**Scope note:** This document maps requirements to use cases and testable acceptance criteria. It does not define implementation, API routes, or storage.

---

## 1. Coverage summary

| Item | Coverage |
|---|---:|
| Functional requirements | FR-001 through FR-032 — 32 of 32 mapped |
| Non-functional requirements with product-observable behavior | NFR-001 through NFR-010 — 10 of 10 mapped |
| Permission rules | PERM-001 through PERM-013 — 13 of 13 mapped |
| Business requirements | BR-001 through BR-012 — 12 of 12 mapped |
| Use cases | UC-001 through UC-015 |
| Acceptance criteria | 65 Given/When/Then criteria |
| Deferred or ambiguous items | Listed without invented behavior |

No FR is left unmapped. Items that the approved baseline defers are explicitly recorded in section 6 and are not converted into product behavior.

---

## 2. Functional requirement traceability

| FR ID | Functional requirement summary | Use case(s) | Acceptance criterion/criteria | Coverage note |
|---|---|---|---|---|
| FR-001 | Guest can register a passenger account | UC-001 | AC-UC-001-01, AC-UC-001-02 | Registration succeeds with server-assigned Passenger role; no staff role from registration. |
| FR-002 | Registered user can log in | UC-002 | AC-UC-002-01, AC-UC-002-02 | Valid login creates a session; invalid login does not. |
| FR-003 | Guest can search without logging in | UC-003 | AC-UC-003-01 | Search succeeds with no session. |
| FR-004 | Authentication required for booking submission and passenger history | UC-002, UC-004, UC-005, UC-010, UC-014 | AC-UC-002-03, AC-UC-004-03, AC-UC-005-01, AC-UC-010-01, AC-UC-014-03 | Booking and own-history access require a Passenger session. |
| FR-005 | Search criteria are origin, destination, departure date | UC-003 | AC-UC-003-01 | Search accepts exactly the approved criteria. |
| FR-006 | Display required train fields and remaining seats | UC-003, UC-004 | AC-UC-003-02, AC-UC-004-01 | Name/number, route, times, fare, and remaining seats are displayed. |
| FR-007 | Times in Bangladesh timezone | UC-003, UC-004, UC-011 | AC-UC-003-03, AC-UC-004-02, AC-UC-011-05 | Displayed in search, detail, and staff-managed train data. |
| FR-008 | Fares in BDT | UC-003, UC-004, UC-011 | AC-UC-003-04, AC-UC-004-02, AC-UC-011-05 | Displayed in search, detail, and staff-managed train data. |
| FR-009 | Select one train and quantity from 1 to displayed remaining seats | UC-005 | AC-UC-005-01, AC-UC-005-02, AC-UC-005-04 | Valid range accepted; invalid range rejected; no per-person limit. |
| FR-010 | Exactly one passenger name per ticket | UC-005 | AC-UC-005-03 | Name count must equal ticket quantity. |
| FR-011 | Re-check availability on provider-reported payment success | UC-007 | AC-UC-007-01, AC-UC-007-05 | Current availability is checked at payment success, including under concurrency. |
| FR-012 | Confirm if available; otherwise show approved refund message | UC-007, UC-008 | AC-UC-007-02, AC-UC-007-05, AC-UC-008-01 | Both branches are covered. |
| FR-013 | Confirmed tickets never exceed 100 | UC-007 | AC-UC-007-04, AC-UC-007-05 | Capacity invariant and concurrent case are covered. |
| FR-014 | Route payment through SSLCommerz using enabled methods | UC-006 | AC-UC-006-01, AC-UC-006-02 | Hosted checkout and configured methods are covered. |
| FR-015 | Confirm only after success plus sufficient availability | UC-005, UC-006, UC-007, UC-008 | AC-UC-005-05, AC-UC-006-03, AC-UC-006-04, AC-UC-007-02, AC-UC-007-06, AC-UC-007-07, AC-UC-008-01 | No confirmation before conditions are met; duplicates do not double-confirm. |
| FR-016 | Assign booking reference to every confirmed booking | UC-007 | AC-UC-007-03 | Non-empty reference asserted; format deferred. |
| FR-017 | Confirmation email after confirmed booking with required content | UC-009 | AC-UC-009-01, AC-UC-009-02, AC-UC-009-04 | Recipient, content, and no-email-before-confirmation are covered. |
| FR-018 | Passenger views only own confirmed bookings | UC-010, UC-014 | AC-UC-010-01, AC-UC-014-03 | Ownership is session-derived. |
| FR-019 | History record fields | UC-010 | AC-UC-010-02 | Reference, train details, names, total paid, and status are covered. |
| FR-020 | Operator/Admin create trains with required fields | UC-011 | AC-UC-011-01 | Required train fields and capacity 100 are covered. |
| FR-021 | Operator/Admin update schedule fields and fare | UC-011 | AC-UC-011-02 | Permitted update fields are covered. |
| FR-022 | Capacity fixed at 100 and later changes rejected | UC-011 | AC-UC-011-01, AC-UC-011-02, AC-UC-011-03 | Creation, update, and rejection paths are covered. |
| FR-023 | Operator/Admin view all bookings | UC-012 | AC-UC-012-01, AC-UC-012-02 | Staff visibility and Passenger denial are covered. |
| FR-024 | Admin creates users and changes roles | UC-013 | AC-UC-013-01, AC-UC-013-02, AC-UC-013-04 | User creation, allowed role change, and role enum are covered. |
| FR-025 | Enforce PERM-001 through PERM-013 for every capability | UC-002, UC-005, UC-010, UC-011, UC-012, UC-013, UC-014, UC-015 | AC-UC-002-03, AC-UC-005-01, AC-UC-010-01, AC-UC-011-04, AC-UC-012-02, AC-UC-013-03, AC-UC-014-01, AC-UC-014-02, AC-UC-014-03, AC-UC-014-04, AC-UC-015-02, AC-UC-015-04, AC-UC-015-06 | Matrix-wide and role-specific enforcement are covered. |
| FR-026 | No cancellation, refund workflow, or waitlist | UC-010, UC-012, UC-015 | AC-UC-010-04, AC-UC-012-03, AC-UC-015-01, AC-UC-015-02 | Exclusions and unchanged booking state are covered. |
| FR-027 | No seat class or seat number selection | UC-004, UC-010, UC-015 | AC-UC-004-04, AC-UC-004-05, AC-UC-010-04, AC-UC-015-03 | No field, capability, or assigned identity. |
| FR-028 | No staff manual booking creation or amendment | UC-012, UC-015 | AC-UC-012-03, AC-UC-015-04 | Staff booking views are read-only; attempts are denied. |
| FR-029 | No seat holds | UC-005, UC-015 | AC-UC-005-05, AC-UC-015-05 | No hold is created or extended before payment. |
| FR-030 | Exact approved refund message | UC-008 | AC-UC-008-02 | Exact text is asserted. |
| FR-031 | No automatic refund | UC-008, UC-015 | AC-UC-008-03, AC-UC-015-06 | No system-initiated refund is asserted. |
| FR-032 | Manual refund is outside application | UC-008, UC-015 | AC-UC-008-03, AC-UC-008-04, AC-UC-015-07 | No in-app workflow or tracking is asserted. |

---

## 3. Non-functional requirement traceability

| NFR ID | Product-observable requirement | Use case(s) | Acceptance criterion/criteria |
|---|---|---|---|
| NFR-001 | Confirmed count never exceeds 100 | UC-007 | AC-UC-007-04, AC-UC-007-05 |
| NFR-002 | Restricted capability denied with no restricted booking data exposed | UC-010, UC-012, UC-014 | AC-UC-010-03, AC-UC-012-02, AC-UC-014-01, AC-UC-014-03, AC-UC-014-04 |
| NFR-003 | Times aligned with Bangladesh timezone | UC-003, UC-004, UC-011 | AC-UC-003-03, AC-UC-004-02, AC-UC-011-05 |
| NFR-004 | Monetary amounts in BDT | UC-003, UC-004, UC-011 | AC-UC-003-04, AC-UC-004-02, AC-UC-011-05 |
| NFR-005 | Confirmed bookings immutable | UC-007, UC-010, UC-012, UC-015 | AC-UC-007-07, AC-UC-010-04, AC-UC-012-03, AC-UC-015-01 |
| NFR-006 | Email content matches confirmed booking record | UC-009 | AC-UC-009-03 |
| NFR-007 | No direct card entry in our applications | UC-006 | AC-UC-006-01 |
| NFR-008 | Pre-payment availability advisory; payment-success availability authoritative | UC-004, UC-005, UC-007 | AC-UC-004-01, AC-UC-005-05, AC-UC-007-01 |
| NFR-009 | Exact refund message displayed | UC-008 | AC-UC-008-02 |
| NFR-010 | No automatic refund capability | UC-008, UC-015 | AC-UC-008-03, AC-UC-015-06 |

---

## 4. Permission traceability

| PERM ID | Capability | Use case(s) | Acceptance criterion/criteria |
|---|---|---|---|
| PERM-001 | Search trains | UC-003 | AC-UC-003-01, AC-UC-014-01 |
| PERM-002 | Register passenger account | UC-001 | AC-UC-001-01, AC-UC-014-01 |
| PERM-003 | Log in | UC-002 | AC-UC-002-01, AC-UC-014-01 |
| PERM-004 | Book tickets | UC-004, UC-005 | AC-UC-004-03, AC-UC-005-01, AC-UC-002-03, AC-UC-014-01 |
| PERM-005 | View own bookings | UC-010 | AC-UC-010-01, AC-UC-014-01 |
| PERM-006 | View all bookings | UC-012 | AC-UC-012-01, AC-UC-012-02, AC-UC-014-01 |
| PERM-007 | Create/update trains and fares | UC-011 | AC-UC-011-01, AC-UC-011-02, AC-UC-011-04, AC-UC-014-01 |
| PERM-008 | Change train capacity — none | UC-011, UC-014, UC-015 | AC-UC-011-03, AC-UC-014-04; UC-015 also names capacity change as unavailable but has no separate numbered criterion |
| PERM-009 | Manage users and roles — Admin only | UC-013 | AC-UC-013-01, AC-UC-013-02, AC-UC-013-03, AC-UC-014-01 |
| PERM-010 | Manually create/amend bookings — none | UC-012, UC-015 | AC-UC-012-03, AC-UC-015-04, AC-UC-014-04 |
| PERM-011 | Cancel or use in-product refund workflow — none | UC-015 | AC-UC-015-01, AC-UC-015-02, AC-UC-014-04 |
| PERM-012 | Join a waitlist — none | UC-015 | AC-UC-015-02, AC-UC-014-04 |
| PERM-013 | Automatic refund — none | UC-008, UC-015 | AC-UC-008-03, AC-UC-015-06, AC-UC-014-04 |

**Clarification for PERM-008:** the precise capacity-change criterion is **AC-UC-011-03** and the all-roles denial criterion is **AC-UC-014-04**. Capacity change is also listed as an unavailable capability in UC-015 but is not separately numbered there.

---

## 5. Business requirement traceability

| BR ID | Business requirement | Use case(s) | Acceptance criterion/criteria |
|---|---|---|---|
| BR-001 | Passengers find trains and book without staff | UC-003, UC-004, UC-005, UC-006, UC-007 | AC-UC-003-01, AC-UC-004-01, AC-UC-005-01, AC-UC-006-01, AC-UC-007-02 |
| BR-002 | Multiple tickets; no per-person limit | UC-005 | AC-UC-005-01, AC-UC-005-04 |
| BR-003 | Capacity fixed at 100 | UC-007, UC-011 | AC-UC-007-04, AC-UC-007-05, AC-UC-011-01, AC-UC-011-03 |
| BR-004 | One name per ticket | UC-005 | AC-UC-005-03 |
| BR-005 | SSLCommerz payment in BDT | UC-003, UC-006 | AC-UC-003-04, AC-UC-006-01, AC-UC-006-02 |
| BR-006 | Confirm only after success and availability | UC-007 | AC-UC-007-01, AC-UC-007-02 |
| BR-007 | Confirmation email to registered address | UC-009 | AC-UC-009-01, AC-UC-009-02 |
| BR-008 | Separate passenger, operator, admin capabilities | UC-014 | AC-UC-014-01, AC-UC-014-02 |
| BR-009 | Staff manage trains and fares | UC-011 | AC-UC-011-01, AC-UC-011-02 |
| BR-010 | Staff view bookings | UC-012 | AC-UC-012-01 |
| BR-011 | Exclude cancellation, refund workflow, waitlist, seat class, seat selection, holds, automatic refunds | UC-015 | AC-UC-015-01 through AC-UC-015-07 |
| BR-012 | Refund notice for paid-but-unconfirmed case | UC-008 | AC-UC-008-01, AC-UC-008-02 |

---

## 6. Ambiguities and missing business rules

The approved baseline explicitly leaves the following unresolved. They are recorded here rather than being converted into new use case behavior.

| ID | Ambiguity or missing rule | Current traceability treatment |
|---|---|---|
| AMB-002 | SSLCommerz status-to-outcome mapping | UC-006 E1 and AC-UC-006-03 assert no confirmation for non-success; user-facing behavior is deferred. |
| AMB-003 | Email delivery failure behavior | UC-009 E1; no retry/fallback criterion. |
| AMB-004 | Search validation, sorting, no-result, identical origin/destination, date ranges | UC-003 E1–E3; no presented behavior invented. |
| AMB-006 | Registration field validation | UC-001 E1; registration behavior exists, field rules deferred. |
| AMB-007 | Booking reference format | AC-UC-007-03 asserts presence only. |
| AMB-008 | Duplicate submission product behavior | AC-UC-007-06 asserts no duplicate confirmation; product UX deferred. |
| AMB-009 | Initial Admin provisioning | UC-013 E3; operational bootstrap, no product use case. |
| AMB-010 | Support path for issues | Deferred; no use case or criterion. |
| AMB-011 | Performance, uptime, accessibility, browser/device, retention, audit | Deferred NFRs; no product behavior invented. |
| AMB-012 | Formatting rules for names, train fields, money | BDT and timezone asserted; precise formats deferred. |
| AMB-013 | Internal tracking for manual refunds | AC-UC-008-04 asserts absence of an in-app view. |
| DAMB-001 | Train template versus dated service | UC-004 E1; date accepted as a search criterion, semantics unresolved. |
| DAMB-005 | Booking identity before confirmation | UC-005 postcondition; no product-visible pre-confirmation reference defined. |
| DAMB-009 | Paid-but-unconfirmed tracking | UC-008 E1; tracking outside application. |
| DCON-001–DCON-005 | Route topology, stops, journey segments, coaches, seats | UC-004 E2 and AC-UC-015-03 assert absence. |
| EX-009 | Confirmation email delivery failure screen | Deferred with AMB-003. |
| EX-010 | No-result search presentation | Deferred with AMB-004. |
| EX-011 | Duplicate submissions/repeated confirmations | Technical no-duplicate confirmation asserted; product behavior deferred. |
| EX-012 | Staff need to identify manual refund payments | Deferred with AMB-013; AC-UC-008-04 asserts absence of in-app view. |

No acceptance criterion asserts a specific behavior for these deferred items.

---

## 7. Use case and acceptance criterion index

| UC ID | Use case | Acceptance criteria in UC |
|---|---|---:|
| UC-001 | Register a Passenger Account | 2 |
| UC-002 | Log In and Route by Role | 3 |
| UC-003 | Search Trains by Origin, Destination, and Date | 4 |
| UC-004 | Review Train Details and Advisory Availability | 5 |
| UC-005 | Submit Booking with Quantity and Named Tickets | 5 |
| UC-006 | Pay Through SSLCommerz Hosted Checkout | 4 |
| UC-007 | Process Payment Success and Confirm Booking | 7 |
| UC-008 | Show Paid-But-Unconfirmed Refund Notice | 4 |
| UC-009 | Send Confirmation Email | 4 |
| UC-010 | View Own Booking History and Detail | 4 |
| UC-011 | Create and Update Trains | 5 |
| UC-012 | View All Bookings | 3 |
| UC-013 | Create Users and Change Roles | 4 |
| UC-014 | Enforce Server-Side Authorization Across Capabilities | 4 |
| UC-015 | Deny Unsupported MVP Capabilities | 7 |
| **Total** |  | **65** |

---

## 8. Final verification checklist

1. **FR coverage:** all FR-001 through FR-032 have at least one use case and one acceptance criterion.
2. **Actor coverage:** Guest, Passenger, Operator, Admin, SSLCommerz, Email Provider, and outside-application manual refund handling are represented.
3. **Search and schedule:** FR-003 through FR-008 are covered by UC-003 and UC-004.
4. **Journey and seat selection:** absence of segments, coaches, seat numbers, and seat classes is covered by UC-004 and UC-015; no selected-seat flow exists.
5. **Availability and concurrency:** FR-011 through FR-013 and NFR-001 are covered by UC-007 criteria, including the one-seat/two-success concurrency case.
6. **Booking confirmation:** FR-015 and FR-016 are covered by UC-007.
7. **Payment and failures:** FR-014 is covered by UC-006; failure/cancel/pending/unknown behavior is explicitly deferred.
8. **Cancellation and refunds:** FR-026 and FR-031–FR-032 are covered by UC-008 and UC-015; no in-app refund workflow exists.
9. **Authentication and authorization:** FR-001, FR-002, FR-004, FR-025, PERM-001–PERM-013, and NFR-002 are covered.
10. **Notifications:** FR-017 and NFR-006 are covered by UC-009; delivery failure behavior is deferred.
11. **Deferred items:** no ambiguity or deferred product risk has been converted into an invented MVP requirement.
