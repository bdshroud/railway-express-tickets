# Operational Runbook — Paid-But-Unconfirmed Manual Refund (`T-038`)

**Scope:** Handling `PAID_UNCONFIRMED` bookings outside the application (`FR-030`–`FR-032`, `BINV-010`, `BINV-011`, `AMB-013`).  
**Important:** There is **no** automatic refund, **no** in-app refund status, and **no** in-app admin refund exception workflow in MVP.

---

## 1. When this applies

When SSLCommerz reports payment success (`VALID`/`VALIDATED`) for a pending booking, the payment-success transaction checks `trains.confirmedCount + quantity <= capacity`. If seats are insufficient:
1. A `payments` record is inserted (`status: "SUCCEEDED"`).
2. `trains.confirmedCount` is unchanged.
3. The booking transitions to `status: "PAID_UNCONFIRMED"` with `refundNotice.code = "REFUND_48H"`, `bookingReference = null`, and `confirmedAt = null`.
4. No confirmation email is sent.
5. The UI displays exactly: `Ticket is not available anymore. Your money will be refunded in 48 hours.`
6. Structured log event `refund_notice_shown` is emitted with `requestId`, `bookingId`, and `trainId`.

---

## 2. Identifying cases requiring manual refund

1. **Staff booking view:** Open `/dashboard/bookings?status=PAID_UNCONFIRMED` (or `GET /api/v1/bookings?status=PAID_UNCONFIRMED` as Operator/Admin).
2. **Payment reconciliation (Admin only):** Cross-reference `bookingId` in `GET /api/v1/payments` (or Atlas `payments` collection) to retrieve:
   - `providerTransactionId` (`tran_id`)
   - `providerValidationId` (`val_id`)
   - `amount.amountMinor` (in paisa; divide by `100` for BDT)
   - `receivedAt`

---

## 3. Manual refund execution and escalation

1. Log in to the SSLCommerz Merchant Portal outside this application.
2. Locate the transaction using `providerTransactionId` (`tran_id`) / `providerValidationId` (`val_id`).
3. Verify the booking status in the app is `PAID_UNCONFIRMED` (never refund a `CONFIRMED` booking).
4. Issue the manual refund through SSLCommerz Merchant Portal / finance reconciliation within the 48-hour commitment.
5. Record the external refund completion in Finance's external ticketing/accounting ledger (not inside this app's database).
6. **Escalation:** If SSLCommerz portal settlement is pending or a dispute occurs, escalate to the Finance Operations owner before the 48-hour window expires.
