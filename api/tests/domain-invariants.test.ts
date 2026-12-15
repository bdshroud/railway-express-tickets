import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ObjectId } from "mongodb";

import type { Booking } from "../src/modules/booking/booking.model.ts";
import { toPublicBooking } from "../src/modules/booking/booking.presenter.ts";
import { buildConfirmationEmailContent } from "../src/modules/notification/email.template.ts";
import {
  signSslCommerzPayload,
  verifySslCommerzHash,
} from "../src/modules/payment/sslcommerz.verifier.ts";
import type { Train } from "../src/modules/train/train.model.ts";
import {
  toPublicTrainDetail,
  toPublicTrainSummary,
} from "../src/modules/train/train.presenter.ts";
import {
  CURRENCY_BDT,
  FIXED_TRAIN_CAPACITY,
  REFUND_NOTICE_CODE,
  REFUND_NOTICE_MESSAGE,
  TRAIN_TIMEZONE,
  isValidYmdDate,
} from "../src/platform/contracts/constants.ts";
import { formatLogEntry, redactLogData } from "../src/platform/logging/logger.ts";

describe("MVP Domain Constants & Invariants", () => {
  it("keeps fixed train capacity at 100, Asia/Dhaka timezone, BDT currency, and exact refund notice text", () => {
    assert.equal(FIXED_TRAIN_CAPACITY, 100);
    assert.equal(TRAIN_TIMEZONE, "Asia/Dhaka");
    assert.equal(CURRENCY_BDT, "BDT");
    assert.equal(REFUND_NOTICE_CODE, "REFUND_48H");
    assert.equal(
      REFUND_NOTICE_MESSAGE,
      "Ticket is not available anymore. Your money will be refunded in 48 hours."
    );
  });

  it("validates YYYY-MM-DD calendar dates strictly", () => {
    assert.equal(isValidYmdDate("2026-12-15"), true);
    assert.equal(isValidYmdDate("2026-02-29"), false);
    assert.equal(isValidYmdDate("2028-02-29"), true);
    assert.equal(isValidYmdDate("15-12-2026"), false);
    assert.equal(isValidYmdDate("not-a-date"), false);
  });

  it("public train projections derive remainingSeats without exposing confirmedCount or createdBy", () => {
    const train: Train = {
      _id: "691f1c2a4f8e5b0012345678",
      name: "Suborno Express",
      number: "EX-701",
      origin: "Dhaka",
      destination: "Chattogram",
      departureTime: "07:00",
      arrivalTime: "12:15",
      timezone: "Asia/Dhaka",
      fare: { amountMinor: 85000, currency: "BDT" },
      capacity: 100,
      confirmedCount: 37,
      createdBy: "usr_staff_1",
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z",
    };

    const summary = toPublicTrainSummary(train) as unknown as Record<string, unknown>;
    assert.equal(summary.id, train._id);
    assert.equal(summary.capacity, 100);
    assert.equal(summary.remainingSeats, 63);
    assert.equal(summary.advisory, true);
    assert.equal("confirmedCount" in summary, false);
    assert.equal("createdBy" in summary, false);

    const detail = toPublicTrainDetail(train) as unknown as Record<string, unknown>;
    assert.equal(detail.remainingSeats, 63);
    assert.equal("confirmedCount" in detail, false);
    assert.equal("createdBy" in detail, false);
  });

  it("booking presenter generates exact refundNotice text from constant only for PAID_UNCONFIRMED", () => {
    const baseBooking: Booking = {
      _id: new ObjectId("691f1d10bf77a2001a4b0001"),
      userId: "usr_1",
      trainId: new ObjectId("691f1c2a4f8e5b0012345678"),
      providerTransactionId: "txn_abc",
      status: "PAID_UNCONFIRMED",
      quantity: 2,
      tickets: [{ passengerName: "Ayesha" }, { passengerName: "Rahim" }],
      totalPaid: { amountMinor: 170000, currency: "BDT" },
      bookingReference: null,
      paymentSucceededAt: new Date("2026-12-01T10:00:00Z"),
      confirmedAt: null,
      refundNotice: {
        code: "REFUND_48H",
        shownAt: new Date("2026-12-01T10:00:00Z"),
      },
      createdAt: new Date("2026-12-01T09:58:00Z"),
      updatedAt: new Date("2026-12-01T10:00:00Z"),
    };

    const publicUnconfirmed = toPublicBooking(baseBooking);
    assert.equal(publicUnconfirmed.bookingReference, null);
    assert.deepEqual(publicUnconfirmed.refundNotice, {
      code: "REFUND_48H",
      message:
        "Ticket is not available anymore. Your money will be refunded in 48 hours.",
    });

    const publicPending = toPublicBooking({
      ...baseBooking,
      status: "PENDING_PAYMENT",
      totalPaid: null,
      paymentSucceededAt: null,
      refundNotice: null,
    });
    assert.equal(publicPending.refundNotice, null);
  });
});

describe("Confirmation Email Content Equality (AC-UC-009-02 / AC-UC-009-03)", () => {
  it("generates email content matching booking reference, train details, passenger names, and BDT total", () => {
    const train: Train = {
      _id: "691f1c2a4f8e5b0012345678",
      name: "Dhaka Express",
      number: "EX-101",
      origin: "Dhaka",
      destination: "Chattogram",
      departureTime: "08:30",
      arrivalTime: "17:45",
      timezone: "Asia/Dhaka",
      fare: { amountMinor: 85000, currency: "BDT" },
      capacity: 100,
      confirmedCount: 2,
      createdBy: "usr_staff_1",
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z",
    };

    const booking: Booking = {
      _id: new ObjectId("691f1d10bf77a2001a4b0001"),
      userId: "usr_1",
      trainId: new ObjectId(train._id),
      providerTransactionId: "txn_abc",
      status: "CONFIRMED",
      quantity: 2,
      tickets: [
        { passengerName: "Ayesha Rahman" },
        { passengerName: "Rahim Rahman" },
      ],
      totalPaid: { amountMinor: 170000, currency: "BDT" },
      bookingReference: "REF-2026-XYZ",
      paymentSucceededAt: new Date("2026-12-01T10:00:00Z"),
      confirmedAt: new Date("2026-12-01T10:00:01Z"),
      refundNotice: null,
      createdAt: new Date("2026-12-01T09:58:00Z"),
      updatedAt: new Date("2026-12-01T10:00:01Z"),
    };

    const email = buildConfirmationEmailContent(booking, train);
    assert.ok(email.subject.includes("REF-2026-XYZ"));
    assert.ok(email.text.includes("REF-2026-XYZ"));
    assert.ok(email.text.includes("Dhaka Express (EX-101)"));
    assert.ok(email.text.includes("Dhaka to Chattogram"));
    assert.ok(email.text.includes("08:30 (Asia/Dhaka)"));
    assert.ok(email.text.includes("17:45 (Asia/Dhaka)"));
    assert.ok(email.text.includes("BDT 1700.00"));
    assert.ok(email.text.includes("Ayesha Rahman"));
    assert.ok(email.text.includes("Rahim Rahman"));
    assert.ok(email.html.includes("REF-2026-XYZ"));
    assert.ok(email.html.includes("BDT 1700.00"));
  });

  it("refuses to build confirmation email for non-confirmed bookings (AC-UC-009-04)", () => {
    const train: Train = {
      _id: "691f1c2a4f8e5b0012345678",
      name: "Dhaka Express",
      number: "EX-101",
      origin: "Dhaka",
      destination: "Chattogram",
      departureTime: "08:30",
      arrivalTime: "17:45",
      timezone: "Asia/Dhaka",
      fare: { amountMinor: 85000, currency: "BDT" },
      capacity: 100,
      confirmedCount: 0,
      createdBy: "usr_staff_1",
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z",
    };

    const unconfirmed: Booking = {
      _id: new ObjectId("691f1d10bf77a2001a4b0001"),
      userId: "usr_1",
      trainId: new ObjectId(train._id),
      providerTransactionId: "txn_abc",
      status: "PAID_UNCONFIRMED",
      quantity: 1,
      tickets: [{ passengerName: "Ayesha Rahman" }],
      totalPaid: { amountMinor: 85000, currency: "BDT" },
      bookingReference: null,
      paymentSucceededAt: new Date(),
      confirmedAt: null,
      refundNotice: { code: "REFUND_48H", shownAt: new Date() },
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    assert.throws(() => buildConfirmationEmailContent(unconfirmed, train));
  });
});

describe("Structured Log Redaction (ADR-0009 / T-005)", () => {
  it("redacts passwords, tokens, secrets, card fields, and passenger lists while preserving requestId", () => {
    const redacted = redactLogData({
      bookingId: "bk_123",
      password: "super-secret-password",
      sessionToken: "tok_secret",
      card_no: "4111111111111111",
      passengerNames: ["Ayesha Rahman"],
      nested: {
        store_passwd: "ssl_secret",
      },
    }) as Record<string, unknown>;

    assert.equal(redacted.bookingId, "bk_123");
    assert.equal(redacted.password, "[REDACTED]");
    assert.equal(redacted.sessionToken, "[REDACTED]");
    assert.equal(redacted.card_no, "[REDACTED]");
    assert.equal(redacted.passengerNames, "[REDACTED]");
    assert.deepEqual(redacted.nested, { store_passwd: "[REDACTED]" });

    const formatted = JSON.parse(
      formatLogEntry("info", "booking_confirmed", "req_test_123", {
        bookingId: "bk_123",
        api_key: "re_secret",
      })
    );
    assert.equal(formatted.requestId, "req_test_123");
    assert.equal(formatted.event, "booking_confirmed");
    assert.equal(formatted.data.api_key, "[REDACTED]");
  });
});

describe("SSLCommerz Signature Verification (T-025)", () => {
  it("accepts a validly signed SSLCommerz payload and rejects tampered payloads", () => {
    const signed = signSslCommerzPayload(
      {
        tran_id: "txn_123",
        val_id: "VAL-123",
        status: "VALID",
        amount: "1700.00",
        currency: "BDT",
      },
      "store-secret-123"
    );

    assert.equal(verifySslCommerzHash(signed, "store-secret-123"), true);
    assert.equal(verifySslCommerzHash(signed, "wrong-secret"), false);
    assert.equal(
      verifySslCommerzHash({ ...signed, amount: "100.00" }, "store-secret-123"),
      false
    );
    assert.equal(
      verifySslCommerzHash(
        { ...signed, verify_sign: "0".repeat(32) },
        "store-secret-123"
      ),
      false
    );
  });
});
