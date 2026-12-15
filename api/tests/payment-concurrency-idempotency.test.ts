import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, beforeEach, describe, it } from "node:test";

import { ObjectId } from "mongodb";

import { signSslCommerzPayload } from "../src/modules/payment/sslcommerz.verifier.ts";
import { REFUND_NOTICE_MESSAGE } from "../src/platform/contracts/constants.ts";
import { createTestHarness, type TestHarness } from "./test-harness.ts";

let h: TestHarness;

const PASSENGER_A = {
  id: "usr_pax_a",
  role: "PASSENGER" as const,
  name: "Ayesha Rahman",
  email: "ayesha@example.com",
};

const PASSENGER_B = {
  id: "usr_pax_b",
  role: "PASSENGER" as const,
  name: "Karim Ahmed",
  email: "karim@example.com",
};

const STORE_PASS = "test_store_pass";

before(async () => {
  h = await createTestHarness();
});

after(async () => {
  await h.close();
});

beforeEach(() => {
  h.trains.clear();
  h.bookings.clear();
  h.payments.clear();
  h.users.clear();
  h.sentEmails.length = 0;
  h.setSession(null);
  h.setTransientConflictsBeforeCommit(0);
  h.setEmailShouldFail(false);

  h.users.set(PASSENGER_A.id, { ...PASSENGER_A, image: null });
  h.users.set(PASSENGER_B.id, { ...PASSENGER_B, image: null });
});

async function createPendingBooking(
  passenger: typeof PASSENGER_A,
  trainId: string,
  names: string[]
) {
  h.setSession({ user: passenger });
  const res = await fetch(`${h.baseUrl}/api/v1/bookings`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "Idempotency-Key": randomUUID(),
    },
    body: JSON.stringify({
      trainId,
      quantity: names.length,
      passengerNames: names,
    }),
  });
  assert.equal(res.status, 201);
  const body = (await res.json()) as { booking: { id: string } };
  const stored = h.bookings.get(body.booking.id);
  assert.ok(stored);
  return stored;
}

describe("Payment Verification, Concurrency Race, Idempotency & Email Side Effects", () => {
  it("handles 1-seat / 2-concurrent-success race: 1 CONFIRMED, 1 PAID_UNCONFIRMED, confirmedCount=100, 1 email (AC-UC-007-05, AC-UC-008-01..02)", async () => {
    const trainId = new ObjectId().toHexString();
    h.trains.set(trainId, {
      _id: trainId,
      name: "Dhaka Express",
      number: "EX-101",
      origin: "Dhaka",
      destination: "Chattogram",
      departureTime: "08:30",
      arrivalTime: "17:45",
      timezone: "Asia/Dhaka",
      fare: { amountMinor: 85000, currency: "BDT" },
      capacity: 100,
      confirmedCount: 99,
      createdBy: "usr_admin",
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z",
    });

    const bookingA = await createPendingBooking(PASSENGER_A, trainId, ["Ayesha Rahman"]);
    const bookingB = await createPendingBooking(PASSENGER_B, trainId, ["Karim Ahmed"]);

    const valToTran = new Map<string, string>([
      ["VAL-A", bookingA.providerTransactionId],
      ["VAL-B", bookingB.providerTransactionId],
    ]);

    h.setValidationResponder(async (valId) => ({
      status: "VALID",
      tran_id: valToTran.get(valId) ?? "",
      amount: "850.00",
      currency: "BDT",
    }));

    const payloadA = signSslCommerzPayload(
      {
        tran_id: bookingA.providerTransactionId,
        val_id: "VAL-A",
        status: "VALID",
        amount: "850.00",
        currency: "BDT",
      },
      STORE_PASS
    );

    const payloadB = signSslCommerzPayload(
      {
        tran_id: bookingB.providerTransactionId,
        val_id: "VAL-B",
        status: "VALID",
        amount: "850.00",
        currency: "BDT",
      },
      STORE_PASS
    );

    const [respA, respB] = await Promise.all([
      fetch(`${h.baseUrl}/api/v1/payments/sslcommerz/ipn`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payloadA),
      }),
      fetch(`${h.baseUrl}/api/v1/payments/sslcommerz/ipn`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payloadB),
      }),
    ]);

    assert.equal(respA.status, 200);
    assert.equal(respB.status, 200);

    const jsonA = (await respA.json()) as { outcome: string; duplicate: boolean };
    const jsonB = (await respB.json()) as { outcome: string; duplicate: boolean };
    const outcomes = [jsonA.outcome, jsonB.outcome].sort();
    assert.deepEqual(outcomes, ["CONFIRMED", "PAID_UNCONFIRMED"]);

    // Never exceed capacity 100
    assert.equal(h.trains.get(trainId)?.confirmedCount, 100);
    assert.equal(h.payments.size, 2);

    // Exactly 1 confirmation email sent to the confirmed passenger's email
    assert.equal(h.sentEmails.length, 1);

    const updatedA = h.bookings.get(bookingA._id.toHexString())!;
    const updatedB = h.bookings.get(bookingB._id.toHexString())!;
    const confirmed = updatedA.status === "CONFIRMED" ? updatedA : updatedB;
    const unconfirmed =
      updatedA.status === "PAID_UNCONFIRMED" ? updatedA : updatedB;

    assert.ok(confirmed.bookingReference);
    assert.equal(unconfirmed.bookingReference, null);
    assert.equal(h.sentEmails[0]?.to, h.users.get(confirmed.userId)?.email);
    assert.ok(h.sentEmails[0]?.text.includes(confirmed.bookingReference));

    // Passenger reading PAID_UNCONFIRMED booking receives exact approved message (AC-UC-008-02)
    h.setSession({
      user: unconfirmed.userId === PASSENGER_A.id ? PASSENGER_A : PASSENGER_B,
    });
    const getUnconfirmed = await fetch(
      `${h.baseUrl}/api/v1/bookings/${unconfirmed._id.toHexString()}`
    );
    assert.equal(getUnconfirmed.status, 200);
    const unconfirmedJson = (await getUnconfirmed.json()) as {
      booking: {
        status: string;
        bookingReference: string | null;
        refundNotice: { code: string; message: string } | null;
      };
    };
    assert.equal(unconfirmedJson.booking.status, "PAID_UNCONFIRMED");
    assert.equal(unconfirmedJson.booking.bookingReference, null);
    assert.equal(
      unconfirmedJson.booking.refundNotice?.message,
      REFUND_NOTICE_MESSAGE
    );
  });

  it("deduplicates duplicate IPN/callback notifications and retries write conflicts without duplicate email (T-019, T-026, AC-UC-007-06)", async () => {
    const trainId = new ObjectId().toHexString();
    h.trains.set(trainId, {
      _id: trainId,
      name: "Parabat Express",
      number: "EX-709",
      origin: "Dhaka",
      destination: "Sylhet",
      departureTime: "06:20",
      arrivalTime: "13:00",
      timezone: "Asia/Dhaka",
      fare: { amountMinor: 50000, currency: "BDT" },
      capacity: 100,
      confirmedCount: 10,
      createdBy: "usr_admin",
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z",
    });

    const booking = await createPendingBooking(PASSENGER_A, trainId, [
      "Ayesha Rahman",
      "Tariq Rahman",
    ]);

    h.setValidationResponder(async () => ({
      status: "VALID",
      tran_id: booking.providerTransactionId,
      amount: "1000.00",
      currency: "BDT",
    }));

    // Force 2 write conflicts before commit
    h.setTransientConflictsBeforeCommit(2);

    const signed = signSslCommerzPayload(
      {
        tran_id: booking.providerTransactionId,
        val_id: "VAL-RETRY",
        status: "VALID",
        amount: "1000.00",
        currency: "BDT",
      },
      STORE_PASS
    );

    const first = await fetch(`${h.baseUrl}/api/v1/payments/sslcommerz/callback`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(signed).toString(),
    });
    assert.equal(first.status, 200);
    const firstJson = (await first.json()) as {
      received: boolean;
      duplicate: boolean;
      outcome: string;
      clientResultPath: string;
    };
    assert.equal(firstJson.received, true);
    assert.equal(firstJson.duplicate, false);
    assert.equal(firstJson.outcome, "CONFIRMED");
    assert.ok(
      firstJson.clientResultPath.startsWith(
        `/payment/success?bookingId=${booking._id.toHexString()}`
      )
    );
    assert.equal(h.trains.get(trainId)?.confirmedCount, 12);
    assert.equal(h.sentEmails.length, 1);

    // Duplicate IPN & callback deliveries -> duplicate: true, zero extra side effects
    const dupIpn = await fetch(`${h.baseUrl}/api/v1/payments/sslcommerz/ipn`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(signed),
    });
    const dupIpnJson = (await dupIpn.json()) as {
      duplicate: boolean;
      outcome: string;
    };
    assert.equal(dupIpnJson.duplicate, true);
    assert.equal(dupIpnJson.outcome, "CONFIRMED");
    assert.equal(h.trains.get(trainId)?.confirmedCount, 12);
    assert.equal(h.payments.size, 1);
    assert.equal(h.sentEmails.length, 1);
  });

  it("rejects tampered signatures with 401 and treats verified non-success/unknown transactions as 200 NO_OP (T-025)", async () => {
    const tampered = await fetch(`${h.baseUrl}/api/v1/payments/sslcommerz/ipn`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        tran_id: "txn_missing",
        val_id: "VAL-BAD",
        status: "VALID",
        verify_key: "tran_id,status",
        verify_sign: "deadbeef",
      }),
    });
    assert.equal(tampered.status, 401);
    const tamperedJson = (await tampered.json()) as { error: { code: string } };
    assert.equal(tamperedJson.error.code, "PROVIDER_VERIFICATION_FAILED");
    assert.equal(h.payments.size, 0);

    // Verified FAILED status -> 200 NO_OP
    const failedSigned = signSslCommerzPayload(
      {
        tran_id: "txn_any",
        status: "FAILED",
      },
      STORE_PASS
    );
    const failedRes = await fetch(`${h.baseUrl}/api/v1/payments/sslcommerz/ipn`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(failedSigned),
    });
    assert.equal(failedRes.status, 200);
    const failedJson = (await failedRes.json()) as {
      received: boolean;
      outcome: string;
    };
    assert.equal(failedJson.received, true);
    assert.equal(failedJson.outcome, "NO_OP");

    // Verified VALID for unknown transaction -> 200 NO_OP
    h.setValidationResponder(async () => ({
      status: "VALID",
      tran_id: "txn_unknown_999",
      amount: "850.00",
      currency: "BDT",
    }));
    const unknownSigned = signSslCommerzPayload(
      {
        tran_id: "txn_unknown_999",
        val_id: "VAL-UNK",
        status: "VALID",
      },
      STORE_PASS
    );
    const unknownRes = await fetch(
      `${h.baseUrl}/api/v1/payments/sslcommerz/ipn`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(unknownSigned),
      }
    );
    assert.equal(unknownRes.status, 200);
    const unknownJson = (await unknownRes.json()) as { outcome: string };
    assert.equal(unknownJson.outcome, "NO_OP");
    assert.equal(h.payments.size, 0);
  });

  it("keeps booking CONFIRMED even if email delivery fails after commit (AMB-003)", async () => {
    const trainId = new ObjectId().toHexString();
    h.trains.set(trainId, {
      _id: trainId,
      name: "Ekota Express",
      number: "EX-705",
      origin: "Dhaka",
      destination: "Panchagarh",
      departureTime: "10:15",
      arrivalTime: "21:00",
      timezone: "Asia/Dhaka",
      fare: { amountMinor: 65000, currency: "BDT" },
      capacity: 100,
      confirmedCount: 0,
      createdBy: "usr_admin",
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z",
    });

    const booking = await createPendingBooking(PASSENGER_A, trainId, [
      "Ayesha Rahman",
    ]);

    h.setValidationResponder(async () => ({
      status: "VALID",
      tran_id: booking.providerTransactionId,
      amount: "650.00",
      currency: "BDT",
    }));
    h.setEmailShouldFail(true);

    const signed = signSslCommerzPayload(
      {
        tran_id: booking.providerTransactionId,
        val_id: "VAL-EMAIL-FAIL",
        status: "VALID",
        amount: "650.00",
        currency: "BDT",
      },
      STORE_PASS
    );

    // Also test browser /payments/success redirect target
    const redirectRes = await fetch(`${h.baseUrl}/api/v1/payments/success`, {
      method: "POST",
      redirect: "manual",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(signed).toString(),
    });
    assert.equal(redirectRes.status, 303);
    assert.equal(
      redirectRes.headers.get("location"),
      `http://localhost:3000/payment/success?bookingId=${booking._id.toHexString()}`
    );
    assert.equal(
      h.bookings.get(booking._id.toHexString())?.status,
      "CONFIRMED"
    );
  });

  it("redirects browser /payments/success to /payment/refund-notice when seats run out (AC-UC-008-02)", async () => {
    const trainId = new ObjectId().toHexString();
    h.trains.set(trainId, {
      _id: trainId,
      name: "Silkcity Express",
      number: "EX-753",
      origin: "Dhaka",
      destination: "Rajshahi",
      departureTime: "14:30",
      arrivalTime: "20:10",
      timezone: "Asia/Dhaka",
      fare: { amountMinor: 45000, currency: "BDT" },
      capacity: 100,
      confirmedCount: 99,
      createdBy: "usr_admin",
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z",
    });

    const booking = await createPendingBooking(PASSENGER_A, trainId, [
      "Ayesha Rahman",
    ]);

    // Exhaust last seat concurrently before payment succeeds
    h.trains.get(trainId)!.confirmedCount = 100;

    h.setValidationResponder(async () => ({
      status: "VALID",
      tran_id: booking.providerTransactionId,
      amount: "450.00",
      currency: "BDT",
    }));

    const signed = signSslCommerzPayload(
      {
        tran_id: booking.providerTransactionId,
        val_id: "VAL-SOLDOUT",
        status: "VALID",
        amount: "450.00",
        currency: "BDT",
      },
      STORE_PASS
    );

    const redirectRes = await fetch(`${h.baseUrl}/api/v1/payments/success`, {
      method: "POST",
      redirect: "manual",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(signed).toString(),
    });
    assert.equal(redirectRes.status, 303);
    assert.equal(
      redirectRes.headers.get("location"),
      `http://localhost:3000/payment/refund-notice?bookingId=${booking._id.toHexString()}`
    );
    assert.equal(
      h.bookings.get(booking._id.toHexString())?.status,
      "PAID_UNCONFIRMED"
    );
    assert.equal(h.sentEmails.length, 0);
  });
});
