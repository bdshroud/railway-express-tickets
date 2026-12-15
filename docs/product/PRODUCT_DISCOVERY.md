# Product Discovery — Railway Ticket Booking System

**Status:** Accepted baseline v2.0  
**Purpose:** Establish product context before technical design.  
**Scope note:** This document intentionally avoids technical architecture decisions.  
**Change note:** v2.0 removes the 10-minute seat hold from MVP and defines payment-time availability confirmation with a manual refund notice.

## 1. Problem statement and target users

### Problem statement

Passengers need a simple, reliable way to find a train, buy tickets, pay, and receive clear confirmation of their booking. Staff need straightforward tools to keep train information accurate and view ticket sales.

Without clear rules for capacity, payment completion, and booking confirmation, the product risks overselling trains, leaving passengers uncertain about whether their purchase succeeded, and creating avoidable manual work for staff.

**Current-state assumption:** There is no existing system to migrate from. Train information will be managed directly in the product.

### Target users

| User group | Primary goal |
|---|---|
| Passenger | Search for a train, book tickets, pay, and receive confirmation |
| Operator | Maintain train information and view bookings |
| Admin | Manage users, roles, and overall system data |

The **passenger** is the primary user. Operator and admin are internal/support users.

---

## 2. User personas and needs

### Passenger

**Goal:** Book the required number of tickets for a journey with minimal confusion.

**Needs:**

- Search available trains by route and date without logging in
- Log in to complete a booking
- Understand departure, arrival, duration, fare, and remaining seats
- Buy more than one ticket in a single booking
- Buy tickets for other named passengers
- Pay confidently and know when the booking is confirmed
- Receive a clear message if tickets are no longer available after payment
- Receive an email confirmation when booking succeeds
- View their own booking history

**Pain points:**

- Uncertainty about whether payment completed
- Unclear seat availability
- Long account/setup steps
- No proof of purchase after payment

### Operator

**Goal:** Keep train information current and understand what has been sold.

**Needs:**

- Create and update train schedules
- Set route, departure/arrival times, and fare
- View bookings for trains
- See how many seats remain
- Resolve routine information issues

### Admin

**Goal:** Maintain overall control of users, roles, and system data.

**Needs:**

- Create or change user roles
- View all trains and bookings
- Manage access for operator/admin accounts
- Oversee exceptional cases manually

---

## 3. Core product capabilities

| Capability | Description |
|---|---|
| Account registration and login | Passengers create accounts and sign in. Staff accounts are provisioned by an admin. |
| Role-based access | Passenger, operator, and admin experiences are separated. |
| Train search | Anyone can search trains by origin, destination, and departure date. Login is required to book. |
| Train details | Search results show schedule, fixed fare, and remaining seats. |
| Ticket booking | Passenger selects a train, number of tickets, and provides one name per ticket. |
| Availability confirmation | Ticket availability is checked when payment succeeds, not held before payment. |
| Payment | Passenger pays through SSLCommerz before the booking becomes confirmed. |
| Booking confirmation | Successful payment plus available seats creates a confirmed booking and booking reference. |
| Ticket-unavailable notice | If payment succeeds but seats are gone, the passenger sees the approved refund message. |
| Manual refund | Refunds for paid-but-unconfirmed bookings are handled manually outside the application. |
| Email confirmation | Passenger receives booking details by email after successful booking. |
| Passenger booking history | Passenger can view their own confirmed bookings. |
| Train management | Operator/admin can create and maintain train schedules and fares. Capacity is fixed at 100. |
| User and role management | Admin can manage users and assign roles. |

### Core product rules

- Maximum **100 seats per train**
- Capacity is fixed and not editable in MVP
- **No seat class**
- **No seat number selection**
- **No per-passenger ticket limit**
- Quantity is limited by remaining seats at the time of booking
- One passenger name is required per ticket
- Passengers may buy tickets for other people
- Search is public; booking requires login
- Fare is fixed per train
- All displayed train times use **Bangladesh timezone**
- Prices are displayed and charged in **BDT**
- Payment is handled through **SSLCommerz**
- Standard payment methods enabled on the SSLCommerz account are accepted
- **No 10-minute seat hold in MVP**
- Availability shown before payment is advisory
- Availability is authoritative only when payment succeeds
- If seats are unavailable after successful payment, the booking is not confirmed
- Approved passenger message: **“Ticket is not available anymore. Your money will be refunded in 48 hours.”**
- Refunds are manual and outside the product
- **No automatic refund in MVP**
- **No cancellation**
- **No refund workflow**
- **No waitlist**
- Email is the MVP notification channel

---

## 4. Product boundaries and MVP scope

### In scope for MVP

| Area | MVP inclusion |
|---|---|
| Accounts | Passenger self-registration/login; operator/admin accounts |
| Roles | Passenger, operator, admin |
| Search | Public search by origin, destination, and date |
| Booking | Logged-in passenger books one or more tickets up to remaining capacity |
| Passenger details | One name per ticket, including tickets for other people |
| Availability check | Availability is checked at payment success |
| Payment | Online payment through SSLCommerz |
| Confirmation | Booking reference and confirmed status after payment success plus availability |
| Ticket-unavailable notice | Approved refund message after payment succeeds but seats are unavailable |
| Email | Confirmation email after successful booking |
| Passenger history | Passenger views their own confirmed bookings |
| Staff tools | Operator/admin manage trains and view bookings |
| Admin tools | Admin manages users and roles |

### Out of scope for MVP

- 10-minute seat hold
- Automatic refund
- In-app refund tracking/admin exception view
- Cancellation
- Refund workflow
- Waitlist
- Seat numbers
- Seat classes
- Per-user ticket limits
- Multi-leg or connecting journeys
- Dynamic pricing
- Coupons, discounts, or loyalty programs
- Counter/offline ticket sales
- External timetable integrations
- SMS or push notifications
- Automated disputes/chargebacks
- Manual booking creation or amendment by staff
- Editing train capacity
- Advanced reporting/analytics
- Legal dependency documents such as invoices or tax receipts, unless required

### Role permissions

| Capability | Passenger | Operator | Admin |
|---|---:|---:|---:|
| Search trains | Yes | Yes | Yes |
| Book tickets | Yes | No | No |
| View own bookings | Yes | No | No |
| View all bookings | No | Yes | Yes |
| Manage trains and fares | No | Yes | Yes |
| Change train capacity | No | No | No |
| Manage users and roles | No | No | Yes |
| Manually create/amend bookings | No | No | No |
| Automatic refund | No | No | No |

### Email confirmation content

The MVP confirmation email includes:

- Booking reference
- Train details
- Passenger names
- Total amount paid

### Passenger booking history content

Passenger booking history includes:

- Booking reference
- Train details
- Passenger names
- Total paid
- Confirmation status

### MVP success criteria

1. A passenger can search, book, pay, and receive confirmation without staff intervention when seats remain available.
2. A train never has more than 100 confirmed tickets.
3. A passenger who pays after seats are gone sees the approved refund message.
4. A passenger can view their own confirmed bookings.
5. Operator/admin users can maintain train data and view bookings.
6. Role boundaries are clear and enforced in the product experience.

---

## 5. Assumptions, constraints, and open questions

### Assumptions

- Train data will be managed manually by staff.
- A train is defined by train name/number, origin, destination, departure time, arrival time, and fare.
- Each train has one fixed fare and one fixed capacity of 100.
- Search is public, but booking requires an account.
- A booking may include multiple named passengers.
- A booking is confirmed only after successful payment **and** available capacity.
- Standard payment methods enabled on the SSLCommerz account are accepted.
- Email is sufficient as the passenger notification channel.
- There is no existing customer, train, or booking data to migrate.
- The product serves Bangladesh users, displays times in Bangladesh timezone, and charges in BDT.
- Manual refunds are handled outside the application.

### Constraints

- Keep the product simple to medium in complexity.
- MVP excludes holds, automatic refunds, cancellation, refund workflows, waitlist, seat selection, and capacity editing.
- Only three roles are planned.
- Capacity is fixed at 100 per train.
- Fare is fixed per train.
- Staff operations should remain lightweight.
- The passenger-facing refund message is fixed and must be shown exactly as approved.

### Deferred product risks

- **Paid-but-unconfirmed payments:** A passenger may pay successfully after all seats are confirmed. The product shows the approved refund message, but no in-app refund tracking is defined. Manual refund must be completed within 48 hours.
- **Internal refund tracking:** No admin view or internal exception record is defined for MVP. This remains unspecified.

### Resolved product decisions

| Decision | Resolution |
|---|---|
| Currency | BDT |
| SSLCommerz payment methods | Standard methods enabled on the SSLCommerz account |
| Passenger email verification | Not required for MVP |
| Support contact/UI | No dedicated support UI in MVP |
| Train fields | Train name/number, origin, destination, departure time, arrival time, and fare |
| Seat hold | Removed from MVP; moved to future version |
| Refund automation | Out of MVP; manual refund outside application |
| Refund message | “Ticket is not available anymore. Your money will be refunded in 48 hours.” |

No critical product unknowns remain for this discovery baseline, except internal refund tracking, which is explicitly deferred.
