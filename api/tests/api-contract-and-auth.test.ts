import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, beforeEach, describe, it } from "node:test";

import { ObjectId } from "mongodb";

import { createTestHarness, type TestHarness } from "./test-harness.ts";

let h: TestHarness;

const PASSENGER_1 = {
  id: "usr_passenger_1",
  role: "PASSENGER" as const,
  name: "Ayesha Rahman",
  email: "ayesha@example.com",
};

const PASSENGER_2 = {
  id: "usr_passenger_2",
  role: "PASSENGER" as const,
  name: "Karim Ahmed",
  email: "karim@example.com",
};

const OPERATOR = {
  id: "usr_operator_1",
  role: "OPERATOR" as const,
  name: "Station Operator",
  email: "operator@example.com",
};

const ADMIN = {
  id: "usr_admin_1",
  role: "ADMIN" as const,
  name: "System Admin",
  email: "admin@example.com",
};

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

  h.users.set(PASSENGER_1.id, { ...PASSENGER_1, image: null });
  h.users.set(PASSENGER_2.id, { ...PASSENGER_2, image: null });
  h.users.set(OPERATOR.id, { ...OPERATOR, image: null });
  h.users.set(ADMIN.id, { ...ADMIN, image: null });
});

async function api(path: string, init: RequestInit = {}) {
  const res = await fetch(`${h.baseUrl}${path}`, init);
  const body = await res.json().catch(() => null);
  return { res, body };
}

describe("HTTP Conventions, Request ID & Envelope Errors", () => {
  it("attaches X-Request-Id and rejects malformed JSON and unsupported media types", async () => {
    const unknown = await api("/api/v1/does-not-exist");
    assert.equal(unknown.res.status, 404);
    assert.equal(unknown.body.error.code, "NOT_FOUND");
    assert.equal(
      unknown.res.headers.get("x-request-id"),
      unknown.body.error.requestId
    );

    h.setSession({ user: PASSENGER_1 });
    const badJson = await api("/api/v1/bookings", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "Idempotency-Key": randomUUID(),
      },
      body: "{bad json",
    });
    assert.equal(badJson.res.status, 400);
    assert.equal(badJson.body.error.code, "INVALID_REQUEST");

    const unsupported = await api("/api/v1/bookings", {
      method: "POST",
      headers: {
        "content-type": "text/plain",
        "Idempotency-Key": randomUUID(),
      },
      body: "hello",
    });
    assert.equal(unsupported.res.status, 415);
    assert.equal(unsupported.body.error.code, "UNSUPPORTED_MEDIA_TYPE");
  });
});

describe("Public Train Catalog, Availability & Staff Train Management (UC-003, UC-004, UC-011)", () => {
  it("allows Guests to search trains, read train details, and read advisory availability without login", async () => {
    const trainId = new ObjectId().toHexString();
    h.trains.set(trainId, {
      _id: trainId,
      name: "Suborno Express",
      number: "EX-701",
      origin: "Dhaka",
      destination: "Chattogram",
      departureTime: "07:00",
      arrivalTime: "12:15",
      timezone: "Asia/Dhaka",
      fare: { amountMinor: 85000, currency: "BDT" },
      capacity: 100,
      confirmedCount: 15,
      createdBy: OPERATOR.id,
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z",
    });

    const list = await api(
      "/api/v1/trains?origin=Dhaka&destination=Chattogram&departureDate=2026-12-15&sort=departureTime:asc"
    );
    assert.equal(list.res.status, 200);
    assert.equal(list.res.headers.get("cache-control"), "no-store");
    assert.equal(list.body.data.length, 1);
    assert.equal(list.body.data[0].remainingSeats, 85);
    assert.equal(list.body.data[0].advisory, true);
    assert.equal(list.body.data[0].timezone, "Asia/Dhaka");
    assert.equal(list.body.data[0].fare.currency, "BDT");
    assert.equal("confirmedCount" in list.body.data[0], false);
    assert.equal("createdBy" in list.body.data[0], false);
    assert.equal(list.body.pagination.totalItems, 1);

    const detail = await api(`/api/v1/trains/${trainId}`);
    assert.equal(detail.res.status, 200);
    assert.equal(detail.body.data.id, trainId);
    assert.equal(detail.body.data.remainingSeats, 85);
    assert.equal("confirmedCount" in detail.body.data, false);

    const avail = await api(`/api/v1/trains/${trainId}/availability`);
    assert.equal(avail.res.status, 200);
    assert.equal(avail.res.headers.get("cache-control"), "no-store");
    assert.deepEqual(avail.body, {
      trainId,
      capacity: 100,
      remainingSeats: 85,
      advisory: true,
      note: "Availability is advisory until payment succeeds.",
    });

    const badSort = await api("/api/v1/trains?sort=unknown:asc");
    assert.equal(badSort.res.status, 400);
    assert.equal(badSort.body.error.code, "VALIDATION_ERROR");
    assert.ok(Array.isArray(badSort.body.error.details.allowedValues));
  });

  it("enforces staff train creation/editing and rejects capacity changes and passenger attempts", async () => {
    const trainPayload = {
      name: "Turna Nishitha",
      number: "EX-742",
      origin: "Dhaka",
      destination: "Chattogram",
      departureTime: "23:30",
      arrivalTime: "05:15",
      fare: { amountMinor: 90000, currency: "BDT" },
    };

    // Guest denied
    const guestCreate = await api("/api/v1/trains", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(trainPayload),
    });
    assert.equal(guestCreate.res.status, 401);

    // Passenger denied (AC-UC-011-04)
    h.setSession({ user: PASSENGER_1 });
    const paxCreate = await api("/api/v1/trains", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(trainPayload),
    });
    assert.equal(paxCreate.res.status, 403);

    // Operator succeeds with fixed capacity 100 (AC-UC-011-01)
    h.setSession({ user: OPERATOR });
    const opCreate = await api("/api/v1/trains", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(trainPayload),
    });
    assert.equal(opCreate.res.status, 201);
    assert.equal(opCreate.body.data.capacity, 100);
    assert.equal(opCreate.body.data.remainingSeats, 100);
    const createdId = opCreate.body.data.id;

    // Capacity change forbidden (AC-UC-011-03)
    const capEdit = await api(`/api/v1/trains/${createdId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ capacity: 120 }),
    });
    assert.equal(capEdit.res.status, 403);
    assert.equal(capEdit.body.error.code, "CAPACITY_CHANGE_FORBIDDEN");

    // Unknown field rejected (strict schema)
    const unknownEdit = await api(`/api/v1/trains/${createdId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ serviceDate: "2026-12-20" }),
    });
    assert.equal(unknownEdit.res.status, 400);
    assert.equal(unknownEdit.body.error.code, "VALIDATION_ERROR");

    // Valid fare & schedule update succeeds (AC-UC-011-02)
    const validEdit = await api(`/api/v1/trains/${createdId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        departureTime: "23:45",
        fare: { amountMinor: 95000, currency: "BDT" },
      }),
    });
    assert.equal(validEdit.res.status, 200);
    assert.equal(validEdit.body.data.departureTime, "23:45");
    assert.equal(validEdit.body.data.capacity, 100);
  });
});

describe("Bookings, Idempotency & Ownership Isolation (UC-005, UC-010, UC-012, UC-014)", () => {
  it("enforces booking validation, idempotency replay/reuse, ownership scoping, and staff read-only filters", async () => {
    const trainId = new ObjectId().toHexString();
    h.trains.set(trainId, {
      _id: trainId,
      name: "Sonar Bangla",
      number: "EX-787",
      origin: "Dhaka",
      destination: "Chattogram",
      departureTime: "07:00",
      arrivalTime: "12:00",
      timezone: "Asia/Dhaka",
      fare: { amountMinor: 100000, currency: "BDT" },
      capacity: 100,
      confirmedCount: 95,
      createdBy: ADMIN.id,
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z",
    });

    // Staff cannot create bookings (BINV-018, AC-UC-015-04)
    h.setSession({ user: OPERATOR });
    const staffBook = await api("/api/v1/bookings", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "Idempotency-Key": randomUUID(),
      },
      body: JSON.stringify({
        trainId,
        quantity: 1,
        passengerNames: ["Staff Passenger"],
      }),
    });
    assert.equal(staffBook.res.status, 403);

    // Passenger validation checks
    h.setSession({ user: PASSENGER_1 });

    // Quantity exceeds advisory remaining (5) -> 409 (AC-UC-005-02)
    const tooMany = await api("/api/v1/bookings", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "Idempotency-Key": randomUUID(),
      },
      body: JSON.stringify({
        trainId,
        quantity: 6,
        passengerNames: ["A", "B", "C", "D", "E", "F"],
      }),
    });
    assert.equal(tooMany.res.status, 409);
    assert.equal(tooMany.body.error.code, "QUANTITY_EXCEEDS_AVAILABILITY");

    // Name count mismatch -> 400 COUNT_MISMATCH (AC-UC-005-03)
    const mismatch = await api("/api/v1/bookings", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "Idempotency-Key": randomUUID(),
      },
      body: JSON.stringify({
        trainId,
        quantity: 2,
        passengerNames: ["Ayesha Rahman"],
      }),
    });
    assert.equal(mismatch.res.status, 400);
    assert.equal(mismatch.body.error.issues[0].code, "COUNT_MISMATCH");

    // Mass-assignment attempt (`status`) rejected
    const massAssign = await api("/api/v1/bookings", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "Idempotency-Key": randomUUID(),
      },
      body: JSON.stringify({
        trainId,
        quantity: 1,
        passengerNames: ["Ayesha"],
        status: "CONFIRMED",
      }),
    });
    assert.equal(massAssign.res.status, 400);

    // Valid creation + idempotent replay + reuse conflict
    const key1 = randomUUID();
    const validPayload = {
      trainId,
      quantity: 2,
      passengerNames: ["Ayesha Rahman", "Rahim Rahman"],
    };
    const created = await api("/api/v1/bookings", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "Idempotency-Key": key1,
      },
      body: JSON.stringify(validPayload),
    });
    assert.equal(created.res.status, 201);
    assert.equal(created.body.booking.status, "PENDING_PAYMENT");
    assert.equal(created.body.booking.bookingReference, null);
    // No seat hold or confirmedCount change before payment (AC-UC-005-05)
    assert.equal(h.trains.get(trainId)?.confirmedCount, 95);
    assert.equal(h.sentEmails.length, 0);

    const replayed = await api("/api/v1/bookings", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "Idempotency-Key": key1,
      },
      body: JSON.stringify(validPayload),
    });
    assert.equal(replayed.res.status, 201);
    assert.equal(replayed.res.headers.get("idempotency-replayed"), "true");
    assert.equal(replayed.body.booking.id, created.body.booking.id);

    const reused = await api("/api/v1/bookings", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "Idempotency-Key": key1,
      },
      body: JSON.stringify({
        trainId,
        quantity: 1,
        passengerNames: ["Different Name"],
      }),
    });
    assert.equal(reused.res.status, 409);
    assert.equal(reused.body.error.code, "IDEMPOTENCY_KEY_REUSE");

    // No per-person limit: passenger 1 can submit another booking (AC-UC-005-04)
    const secondBooking = await api("/api/v1/bookings", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "Idempotency-Key": randomUUID(),
      },
      body: JSON.stringify({
        trainId,
        quantity: 2,
        passengerNames: ["Ayesha Rahman", "Extra Guest"],
      }),
    });
    assert.equal(secondBooking.res.status, 201);

    // Passenger 2 cannot read Passenger 1's booking or filter by userId (AC-UC-010-03)
    h.setSession({ user: PASSENGER_2 });
    const otherRead = await api(`/api/v1/bookings/${created.body.booking.id}`);
    assert.equal(otherRead.res.status, 404);

    const otherInit = await api("/api/v1/payments/init", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ bookingId: created.body.booking.id }),
    });
    assert.equal(otherInit.res.status, 404);

    const paxList = await api("/api/v1/bookings");
    assert.equal(paxList.res.status, 200);
    assert.equal(paxList.body.data.length, 0);

    const paxFilterUserId = await api(
      `/api/v1/bookings?userId=${PASSENGER_1.id}`
    );
    assert.equal(paxFilterUserId.res.status, 403);

    // Operator/Admin can list all bookings & filter by status/sort (AC-UC-012-01)
    h.setSession({ user: OPERATOR });
    const staffList = await api(
      `/api/v1/bookings?status=PENDING_PAYMENT&sort=createdAt:desc`
    );
    assert.equal(staffList.res.status, 200);
    assert.equal(staffList.body.data.length, 2);
  });
});

describe("Admin Users, Role Matrix, Payments Read & Capability Absence (UC-013, UC-014, UC-015)", () => {
  it("restricts /admin/users and /payments to Admin and verifies absence of excluded capabilities", async () => {
    // Non-admin cannot create users, change roles, or read payments
    for (const actor of [null, { user: PASSENGER_1 }, { user: OPERATOR }]) {
      h.setSession(actor);
      const expected = actor === null ? 401 : 403;

      const listUsers = await api("/api/v1/admin/users");
      assert.equal(listUsers.res.status, expected);

      const createUser = await api("/api/v1/admin/users", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: "New User",
          email: "new@example.com",
          password: "password123",
          role: "OPERATOR",
        }),
      });
      assert.equal(createUser.res.status, expected);

      const changeRole = await api(
        `/api/v1/admin/users/${PASSENGER_1.id}/role`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ role: "ADMIN" }),
        }
      );
      assert.equal(changeRole.res.status, expected);

      const listPayments = await api("/api/v1/payments");
      assert.equal(listPayments.res.status, expected);
    }

    // Admin creates user and updates role (AC-UC-013-01..04)
    h.setSession({ user: ADMIN });
    const created = await api("/api/v1/admin/users", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "New Operator",
        email: "op2@example.com",
        password: "password123",
        role: "OPERATOR",
      }),
    });
    assert.equal(created.res.status, 201);
    assert.equal(created.body.data.role, "OPERATOR");

    const badRole = await api("/api/v1/admin/users", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Invalid Role",
        email: "invalidrole@example.com",
        password: "password123",
        role: "SUPERADMIN",
      }),
    });
    assert.equal(badRole.res.status, 400);

    const updatedRole = await api(
      `/api/v1/admin/users/${created.body.data.id}/role`,
      {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ role: "ADMIN" }),
      }
    );
    assert.equal(updatedRole.res.status, 200);
    assert.equal(updatedRole.body.data.role, "ADMIN");

    const paymentsList = await api("/api/v1/payments");
    assert.equal(paymentsList.res.status, 200);
    assert.deepEqual(paymentsList.body.data, []);

    // Excluded MVP capabilities must not exist (AC-UC-015-01..07, T-037)
    const absentRoutes: Array<[string, string]> = [
      ["POST", "/api/v1/trains/691f1c2a4f8e5b0012345678/holds"],
      ["POST", "/api/v1/trains/691f1c2a4f8e5b0012345678/reservations"],
      ["POST", "/api/v1/bookings/691f1d10bf77a2001a4b0001/confirm"],
      ["POST", "/api/v1/bookings/691f1d10bf77a2001a4b0001/cancel"],
      ["DELETE", "/api/v1/bookings/691f1d10bf77a2001a4b0001"],
      ["DELETE", "/api/v1/trains/691f1c2a4f8e5b0012345678"],
      ["POST", "/api/v1/payments/691f1d20aa11bb001a4b0009/refund"],
      ["GET", "/api/v1/availability/events"],
    ];
    for (const [method, path] of absentRoutes) {
      const check = await api(path, { method });
      assert.equal(check.res.status, 404, `Expected 404 for ${method} ${path}`);
    }
  });
});
