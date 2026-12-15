# Domain Model — Railway Ticket Booking System

**Version:** Domain Model v2.0  
**Status:** Approved baseline  
**Source:** `docs/requirements/SRS.md` v2.0  
**Scope note:** This document is conceptual domain modeling only. It does not design MongoDB collections, database schemas, APIs, or technical components.

---

## 1. Domain boundary

The MVP domain covers:

- Passenger registration and login
- Public train search
- Ticket booking with named passengers
- SSLCommerz payment
- Payment-time availability confirmation
- Booking confirmation and confirmation email
- Paid-but-unconfirmed refund notice
- Passenger booking history
- Operator/admin train management
- Operator/admin booking visibility
- Admin user and role management

The MVP domain excludes:

- 10-minute seat hold
- Automatic refund
- In-app refund tracking/admin exception view
- Cancellation, refund workflow, and waitlist
- Seat classes, seat numbers, coaches, and individual seat identity
- Intermediate stops, journey segments, and multi-leg journeys
- Manual staff creation or amendment of bookings

---

## 2. Entities and value objects

### 2.1 MVP entities

| ID | Entity | Responsibility | SRS basis |
|---|---|---|---|
| ENT-001 | `Account` | Represents a registered user with one role. | FR-001, FR-002, ROLE-001–003 |
| ENT-002 | `Train` | Represents a bookable train with schedule, origin/destination pair, fare, and fixed capacity. | FR-006, FR-020–FR-022 |
| ENT-003 | `Booking` | Represents a passenger’s ticket request and its confirmation outcome. | FR-004, FR-009–FR-013, FR-015 |
| ENT-004 | `Payment` | Represents the payment outcome associated with a booking. Exact identity is unresolved. | FR-014, FR-015, AMB-002 |

### 2.2 MVP value objects

| ID | Value object | Definition | SRS basis |
|---|---|---|---|
| VO-001 | `Role` | One of `PASSENGER`, `OPERATOR`, or `ADMIN`. | ROLE-001–003 |
| VO-002 | `StationRef` | An origin or destination reference. Exact format is unresolved. | FR-005, FR-006, AMB-012 |
| VO-003 | `RouteKey` | MVP route concept: origin plus destination only. It is not a full path topology. | FR-005, FR-006 |
| VO-004 | `Schedule` | Departure time, arrival time, and Bangladesh timezone context. Date binding is unresolved. | FR-006, FR-007, FR-020, DAMB-001 |
| VO-005 | `Money` | An amount expressed in BDT. | FR-008, FR-017, CON-006 |
| VO-006 | `SeatInventory` | Count-based inventory: capacity 100 and confirmed count. Remaining seats = 100 − confirmed tickets. | FR-013, NFR-001, AMB-005 resolved |
| VO-007 | `TicketQuantity` | Number of tickets requested in a booking. Valid range is 1 to remaining seats. | FR-009 |
| VO-008 | `PassengerName` | One name attached to one ticket. Validation rules are deferred. | FR-010, AMB-012 |
| VO-009 | `BookingReference` | Reference assigned to a confirmed booking. Format is deferred. | FR-016, AMB-007 |
| VO-010 | `Ticket` | Named proof of booking inside a booking. No seat, coach, class, or separate ticket number is defined in MVP. | FR-010, FR-017, FR-027 |
| VO-011 | `PaymentOutcome` | MVP recognizes provider-reported success only. Other outcomes are deferred. | FR-015, AMB-002 |
| VO-012 | `ConfirmationEmailContent` | Booking reference, train details, passenger names, and total paid. | FR-017, NFR-006 |
| VO-013 | `RefundNotice` | Exact approved message shown when payment succeeds but tickets are unavailable. | FR-030 |
| VO-014 | `BookingStatus` | `PENDING_PAYMENT`, `CONFIRMED`, or `PAID_UNCONFIRMED`. | FR-012, FR-015 |

### 2.3 Deferred domain concepts

These concepts are **not part of the MVP model**.

| ID | Concept | MVP status | Reason |
|---|---|---|---|
| DCON-001 | Full `Route` topology | Deferred | SRS defines only origin and destination search fields. |
| DCON-002 | `IntermediateStop` | Deferred | No SRS requirement defines stops. |
| DCON-003 | `JourneySegment` | Deferred | Segments require stops, which are out of MVP scope. |
| DCON-004 | `Coach` | Deferred | Seat class and seat number selection are explicitly excluded. |
| DCON-005 | `Seat` identity | Deferred | MVP uses count-based capacity only. |
| DCON-006 | Ticket number | Deferred | Only booking reference is required. |
| DCON-007 | `SeatHold` | Deferred to future version | Removed from MVP by approved product decision. |
| DCON-008 | Automatic refund | Deferred to future version | Explicitly out of MVP. |
| DCON-009 | Internal refund tracking | Deferred | No admin view or exception record is defined. |

---

## 3. Relationships and aggregates

### 3.1 Relationship summary

| ID | Relationship | Cardinality | Meaning |
|---|---|---|---|
| REL-001 | `Account` has `Role` | 1 account → 1 role | Role controls permitted capabilities. |
| REL-002 | `Account` owns `Booking` | 1 account → 0..* bookings | Passenger views only own bookings. |
| REL-003 | `Booking` selects `Train` | 1 booking → 1 train | A booking is for one train. |
| REL-004 | `Train` has `RouteKey` | 1 train → 1 route key | MVP route is origin/destination only. |
| REL-005 | `Train` has `Schedule` | 1 train → 1 schedule | Schedule times are shown in Bangladesh timezone. |
| REL-006 | `Train` has `SeatInventory` | 1 train → 1 inventory | Inventory enforces fixed capacity of 100. |
| REL-007 | `Booking` contains `Ticket` | 1 booking → 1..* tickets | One ticket per passenger name. |
| REL-008 | `Booking` has `BookingReference` | 1 confirmed booking → 1 reference | Reference is assigned on confirmation. |
| REL-009 | `Booking` associates with `Payment` | 1 booking → 0..1 payment | Payment identity is unresolved. |
| REL-010 | `ConfirmationEmailContent` derives from `Booking` | 1 email content → 1 booking | Email content must match booking data. |
| REL-011 | `Booking` may show `RefundNotice` | 1 paid-unconfirmed booking → 1 notice | Notice is shown when payment succeeds but seats are unavailable. |

### 3.2 Mermaid class diagram — MVP domain concepts

```mermaid
classDiagram
    direction LR

    class Account {
        +AccountId id
        +Role role
    }

    class Role {
        <<ValueObject>>
        +PASSENGER
        +OPERATOR
        +ADMIN
    }

    class Train {
        +TrainNumber number
        +Schedule schedule
        +RouteKey routeKey
        +SeatInventory inventory
        +Money fare
    }

    class Schedule {
        <<ValueObject>>
        +TimeOnly departureTime
        +TimeOnly arrivalTime
        +BangladeshTimezone zone
    }

    class RouteKey {
        <<ValueObject>>
        +StationRef origin
        +StationRef destination
    }

    class StationRef {
        <<ValueObject>>
        +String value
    }

    class Money {
        <<ValueObject>>
        +BDT amount
    }

    class SeatInventory {
        <<ValueObject>>
        +int capacity
        +int confirmedCount
        +int remainingSeats()
    }

    class TicketQuantity {
        <<ValueObject>>
        +int value
    }

    class Booking {
        +BookingStatus status
        +TicketQuantity quantity
        +Money totalPaid
    }

    class BookingStatus {
        <<ValueObject>>
        +PENDING_PAYMENT
        +CONFIRMED
        +PAID_UNCONFIRMED
    }

    class PassengerName {
        <<ValueObject>>
        +String value
    }

    class Ticket {
        <<ValueObject>>
        +PassengerName passengerName
    }

    class BookingReference {
        <<ValueObject>>
        +String value
    }

    class Payment {
        +PaymentOutcome outcome
    }

    class PaymentOutcome {
        <<ValueObject>>
        +SUCCEEDED
    }

    class RefundNotice {
        <<ValueObject>>
        +String approvedMessage
    }

    class ConfirmationEmailContent {
        <<ValueObject>>
        +BookingReference reference
        +TrainDetails trainDetails
        +PassengerNames names
        +Money totalPaid
    }

    Account "1" --> "1" Role : has
    Account "1" o-- "0..*" Booking : owns

    Train "1" *-- "1" Schedule : scheduled by
    Train "1" *-- "1" RouteKey : serves
    Train "1" *-- "1" SeatInventory : inventory
    Train "1" --> "1" Money : fare
    RouteKey "1" *-- "1" StationRef : origin
    RouteKey "1" *-- "1" StationRef : destination

    Booking "1" --> "1" Train : selects
    Booking "1" --> "1" BookingStatus : state
    Booking "1" *-- "1" TicketQuantity : quantity
    Booking "1" *-- "0..*" Ticket : tickets
    Booking "1" *-- "0..1" BookingReference : assigned on confirmation
    Booking "1" --> "0..1" Payment : payment
    Booking "1" *-- "1" Money : total paid
    Booking "1" *-- "0..1" RefundNotice : paid but unavailable

    Ticket "1" *-- "1" PassengerName : named for
    Payment "1" --> "1" PaymentOutcome : outcome
    ConfirmationEmailContent ..> Booking : generated from

    note for Schedule "Date binding is unresolved (DAMB-001)."
    note for SeatInventory "Remaining seats = 100 minus confirmed tickets. No hold count exists in MVP."
    note for RefundNotice "Exact text: Ticket is not available anymore. Your money will be refunded in 48 hours."
    note for PaymentOutcome "Only provider-reported success is defined. Other outcomes are deferred."
```

### 3.3 Mermaid aggregate diagram

```mermaid
flowchart LR
    subgraph TRAIN_AGG["Train Aggregate — MVP"]
        T[Train root]
        SCH[Schedule VO]
        RK[RouteKey VO]
        INV[SeatInventory VO]
        FARE[Money VO]
        T --- SCH
        T --- RK
        T --- INV
        T --- FARE
    end

    subgraph BOOKING_AGG["Booking Aggregate — MVP"]
        B[Booking root]
        STATUS[BookingStatus VO]
        QTY[TicketQuantity VO]
        REF[BookingReference VO]
        TKT[Ticket VO 1..*]
        PAID[Money VO]
        NOTICE[RefundNotice VO 0..1]
        B --- STATUS
        B --- QTY
        B --- REF
        B --- TKT
        B --- PAID
        B --- NOTICE
    end

    subgraph ACCOUNT_AGG["Account Aggregate — MVP"]
        A[Account root]
        ROLE[Role VO]
        A --- ROLE
    end

    subgraph PAYMENT_CONCEPT["Payment Concept — identity deferred"]
        P[Payment]
        PO[PaymentOutcome VO]
        P --- PO
    end

    A --> B : owns
    B --> T : selects
    B --> P : requires

    subgraph FUTURE["Future Version Only — Not MVP"]
        FR[Full Route]
        IS[IntermediateStop]
        JS[JourneySegment]
        CO[Coach]
        SE[Seat]
        HOLD[SeatHold]
        REFUND[Automatic Refund]
        FR --- IS
        IS --- JS
        CO --- SE
    end

    classDef future fill:#f7f7f7,stroke:#999,stroke-dasharray: 4 4
    class FR,IS,JS,CO,SE,HOLD,REFUND future
```

---

## 4. Domain services and events

### 4.1 Domain services

These are domain responsibilities, not technical components.

| ID | Service | Responsibility | SRS/domain basis |
|---|---|---|---|
| DSVC-001 | `TrainSearchService` | Match trains using origin, destination, and departure date. Matching semantics are deferred. | FR-005, FR-006, AMB-004 |
| DSVC-002 | `AvailabilityReadService` | Report remaining seats as capacity minus confirmed tickets. | FR-006, FR-009 |
| DSVC-003 | `PaymentOutcomeService` | Accept provider-reported success as the only defined MVP outcome. Other outcomes are deferred. | FR-014, FR-015, AMB-002 |
| DSVC-004 | `AvailabilityConfirmationService` | At payment success, atomically evaluate current availability and decide whether the booking can be confirmed. | FR-011, FR-012, NFR-001 |
| DSVC-005 | `BookingConfirmationService` | Confirm the booking, assign a booking reference, and make the booking immutable. | FR-012, FR-015, FR-016 |
| DSVC-006 | `RefundNoticeService` | Produce the approved refund message when payment succeeds but availability is insufficient. | FR-030 |
| DSVC-007 | `TicketIssuanceService` | Produce one ticket value per passenger name within a confirmed booking. | FR-010, VO-010 |
| DSVC-008 | `ConfirmationEmailService` | Generate confirmation email content from confirmed booking data. Failure handling is deferred. | FR-017, NFR-006, AMB-003 |
| DSVC-009 | `AccessControlService` | Enforce role permissions for booking, history, train management, and user/role management. | PERM-001–013, FR-025 |
| DSVC-010 | `TrainManagementService` | Create and update train schedule fields and fare while keeping capacity fixed at 100. | FR-020–FR-022 |
| DSVC-011 | `UserRoleService` | Create users and change roles according to admin permission. | FR-024 |

### 4.2 Domain events

| ID | Event | Meaning |
|---|---|---|
| DEVT-001 | `TrainCreated` | A train was created with schedule, route key, fare, and fixed capacity. |
| DEVT-002 | `TrainScheduleUpdated` | A train’s schedule fields or fare were updated. |
| DEVT-003 | `PaymentSuccessReceived` | Provider-reported success was received for a payment. |
| DEVT-004 | `AvailabilityCheckedAtPayment` | Current availability was evaluated after payment success. |
| DEVT-005 | `BookingConfirmed` | A booking became confirmed and received a booking reference. |
| DEVT-006 | `TicketUnavailableAfterPayment` | Payment succeeded but availability was insufficient. |
| DEVT-007 | `RefundNoticeShown` | The approved refund message was shown to the passenger. |
| DEVT-008 | `ConfirmationEmailRequested` | A confirmation email should be generated from a confirmed booking. |
| DEVT-009 | `ConfirmationEmailSent` | A confirmation email was sent to the registered email address. |
| DEVT-010 | `UserRoleChanged` | A user’s role was changed by an Admin. |

### 4.3 Mermaid event flow

```mermaid
flowchart LR
    E1[TrainCreated / TrainScheduleUpdated] --> C1[Train data available for search]

    E3[PaymentSuccessReceived] --> E4[AvailabilityCheckedAtPayment]
    E4 --> R4A{Availability sufficient?}
    R4A -- Yes --> E5[BookingConfirmed]
    E5 --> E8[ConfirmationEmailRequested]
    E8 --> E9[ConfirmationEmailSent]

    R4A -- No --> E6[TicketUnavailableAfterPayment]
    E6 --> E7[RefundNoticeShown]
    E7 --> MANUAL[Manual refund outside application]

    E10[UserRoleChanged] --> C2[Permissions reflect new role]

    subgraph DEFERRED["Deferred — no MVP flow"]
        D1[PaymentFailureReceived]
        D2[EmailDeliveryFailed]
        D3[AutomaticRefundRequested]
    end

    classDef deferred fill:#f7f7f7,stroke:#999,stroke-dasharray: 4 4
    class D1,D2,D3 deferred
```

---

## 5. Lifecycles

### 5.1 Booking lifecycle

```mermaid
stateDiagram-v2
    [*] --> PendingPayment : booking submitted with names and quantity
    PendingPayment --> Confirmed : payment success and availability sufficient
    PendingPayment --> PaidUnconfirmed : payment success but availability insufficient
    Confirmed --> [*] : immutable MVP endpoint
    PaidUnconfirmed --> [*] : refund notice shown; manual refund outside app

    note right of PendingPayment
      No seat hold exists in MVP.
      Availability shown before payment is advisory.
    end note

    note right of Confirmed
      Booking reference is assigned here.
      No edit, cancel, or refund exists in MVP.
    end note

    note right of PaidUnconfirmed
      Message: Ticket is not available anymore.
      Your money will be refunded in 48 hours.
      No automatic refund is performed.
    end note
```

### 5.2 Payment lifecycle

```mermaid
stateDiagram-v2
    [*] --> PaymentInitiated : passenger starts payment
    PaymentInitiated --> AwaitingProvider : redirected to SSLCommerz
    AwaitingProvider --> PaymentSucceeded : provider-reported success
    PaymentSucceeded --> AvailabilityDecision : availability checked
    AvailabilityDecision --> BookingConfirmedPath : seats available
    AvailabilityDecision --> RefundNoticePath : seats unavailable
    BookingConfirmedPath --> [*]
    RefundNoticePath --> [*]

    note right of AwaitingProvider
      Failure, cancellation, pending, and unknown
      statuses are not defined for MVP and are
      handled in a future version.
    end note
```

### 5.3 Ticket lifecycle

```mermaid
stateDiagram-v2
    [*] --> TicketRequested : passenger name captured for one ticket
    TicketRequested --> TicketIssued : booking confirmed
    TicketIssued --> [*] : immutable proof in MVP

    TicketRequested --> TicketNotIssued : payment succeeded but seats unavailable
    TicketNotIssued --> [*] : refund notice shown

    note right of TicketIssued
      No seat number, coach, class, or ticket number is assigned.
    end note
```

---

## 6. Routes, stops, schedules, segments, coaches, and seats

| Concept | MVP treatment | Domain status | SRS basis |
|---|---|---|---|
| Route | Origin/destination pair only, represented by `RouteKey`. No topology. | In MVP, limited form. | FR-005, FR-006 |
| Intermediate stop | Not modeled in MVP. No requirement defines stop order, names, or timing. | Deferred. | No SRS requirement |
| Schedule | Departure time, arrival time, and Bangladesh timezone. Date binding to a specific occurrence is unresolved. | In MVP, partial. | FR-006, FR-007, FR-020, DAMB-001 |
| Journey segment | Not modeled in MVP because segments require stops. | Deferred. | No SRS requirement |
| Coach | Not modeled in MVP. | Deferred. | FR-027, CON-004 |
| Seat | Only count-based capacity exists. No seat identity or selection. | In MVP as a count, not an entity. | FR-013, CON-001, FR-027 |
| Seat hold | Removed from MVP. | Future version. | FR-029 |

### Future-only topology sketch

```mermaid
classDiagram
    direction LR

    class FullRoute {
        <<Future Only>>
        +OrderedStopSequence stops
    }

    class IntermediateStop {
        <<Future Only>>
        +StationRef station
        +TimeOnly arrivalTime
        +TimeOnly departureTime
    }

    class JourneySegment {
        <<Future Only>>
        +StopRef fromStop
        +StopRef toStop
        +Money segmentFare
    }

    class Coach {
        <<Future Only>>
        +CoachNumber number
        +SeatCount capacity
    }

    class Seat {
        <<Future Only>>
        +SeatNumber number
        +SeatStatus status
    }

    FullRoute "1" --> "2..*" IntermediateStop : ordered stops
    IntermediateStop "1" --> "0..*" JourneySegment : segments
    Coach "1" *-- "1..*" Seat : contains

    note for FullRoute "Not part of MVP. SRS defines only origin and destination."
    note for Coach "Not part of MVP. Seat classes and numbers are excluded."
    note for Seat "Not part of MVP. Capacity is count-based only."
```

---

## 7. Terminology

| Term | Meaning in this project |
|---|---|
| Account | A registered user with a role. |
| Guest | An unauthenticated visitor who may search but not book. |
| Passenger | A user role that can book and view own bookings. |
| Operator | A staff role that can manage trains and view all bookings. |
| Admin | A staff role that can manage users/roles and has full staff visibility. |
| Train | A bookable train with schedule, route key, fare, and fixed capacity. Exact dated-service identity is deferred. |
| RouteKey | The MVP route concept: origin plus destination. It is not a full route path. |
| Schedule | Departure and arrival times displayed in Bangladesh timezone. |
| Seat inventory | Count-based capacity of 100 and confirmed ticket count. |
| Remaining seats | Capacity minus confirmed tickets. Displayed before payment but not guaranteed. |
| Booking | A passenger’s ticket request and its state up to confirmation or refund notice. |
| Ticket | One named proof of booking within a booking. No seat or class is assigned. |
| Passenger name | The name attached to one ticket. |
| Booking reference | The reference assigned to a confirmed booking. Format is deferred. |
| Payment outcome | Provider-reported result. Only success is defined for MVP. |
| Confirmation | The state where a booking is valid after successful payment and available capacity. |
| Paid-unconfirmed | Payment succeeded but no booking was confirmed because seats were unavailable. |
| Refund notice | Exact message shown for paid-unconfirmed cases. |
| Seat hold | Future-version concept; not part of MVP. |
| Automatic refund | Future-version concept; not part of MVP. |
| Intermediate stop | Future-version concept; not part of MVP. |
| Journey segment | Future-version concept; not part of MVP. |
| Coach | Future-version concept; not part of MVP. |
| Seat | Future-version concept; MVP uses only a capacity count. |

---

## 8. Deferred domain ambiguities

| ID | Ambiguity | Linked SRS item | MVP treatment |
|---|---|---|---|
| DAMB-001 | Is a `Train` a reusable schedule template or a specific dated service? | AMB-004, AMB-011 | Unresolved; no dated-service lifecycle defined. |
| DAMB-002 | Should the full route contain ordered intermediate stops? | No direct SRS requirement | Out of MVP. |
| DAMB-003 | What defines a journey segment between stops? | No direct SRS requirement | Out of MVP. |
| DAMB-004 | Are coaches and seats modeled as identities in any future version? | AMB-012, FR-027 | Out of MVP. |
| DAMB-005 | What identifies a booking before confirmation? | AMB-007, AMB-008 | Unresolved; only confirmed booking reference is required. |
| DAMB-006 | What is the exact ticket identity or ticket number? | AMB-007 | Out of MVP. |
| DAMB-007 | How are payment statuses mapped to domain outcomes? | AMB-002 | Only success is in MVP; all others deferred. |
| DAMB-008 | What validation rules apply to names, stations, money, and dates? | AMB-012 | Out of MVP. |
| DAMB-009 | How will paid-but-unconfirmed payments be tracked for manual refund? | AMB-013 | Out of MVP; only passenger notice is defined. |

No database tables or MongoDB collections are defined in this document.
