import type { Server } from "node:http";
import { ObjectId, type Filter, type Sort } from "mongodb";

import app from "../src/app.ts";
import { disconnectFromMongoDB } from "../src/config/db.ts";
import {
  resetSessionResolver,
  setSessionResolver,
  type SessionPayload,
} from "../src/middleware/require-role.ts";
import type { Booking } from "../src/modules/booking/booking.model.ts";
import {
  resetBookingRepository,
  setBookingRepository,
} from "../src/modules/booking/booking.service.ts";
import type { Role } from "../src/modules/identity/user.model.ts";
import type { PublicUser } from "../src/modules/identity/user.repository.ts";
import {
  resetUserRepository,
  setUserRepository,
} from "../src/modules/identity/user.service.ts";
import {
  resetEmailSender,
  setEmailSender,
  type EmailMessage,
} from "../src/modules/notification/email.adapter.ts";
import type { Payment } from "../src/modules/payment/payment.model.ts";
import {
  resetPaymentStore,
  resetSslCommerzFactory,
  setPaymentStore,
  setSslCommerzFactory,
  type PaymentTransactionContext,
} from "../src/modules/payment/payment.service.ts";
import type { Train } from "../src/modules/train/train.model.ts";
import {
  resetTrainRepository,
  setTrainRepository,
} from "../src/modules/train/train.service.ts";

export interface TestHarness {
  baseUrl: string;
  trains: Map<string, Train>;
  bookings: Map<string, Booking>;
  payments: Map<string, Payment>;
  users: Map<string, PublicUser>;
  sentEmails: EmailMessage[];
  setSession: (session: SessionPayload | null) => void;
  setTransientConflictsBeforeCommit: (count: number) => void;
  setEmailShouldFail: (fail: boolean) => void;
  setValidationResponder: (
    fn: (valId: string) => Promise<{
      status?: string;
      tran_id?: string;
      amount?: string | number;
      currency?: string;
      currency_type?: string;
    }>
  ) => void;
  close: () => Promise<void>;
}

function matchesFilter(booking: Booking, filter: Filter<Booking>): boolean {
  if (filter.userId && booking.userId !== filter.userId) {
    return false;
  }
  if (
    filter.trainId instanceof ObjectId &&
    !booking.trainId.equals(filter.trainId)
  ) {
    return false;
  }
  if (filter.status && booking.status !== filter.status) {
    return false;
  }
  if (filter.createdAt && typeof filter.createdAt === "object") {
    const range = filter.createdAt as { $gte?: Date; $lte?: Date };
    if (range.$gte && booking.createdAt < range.$gte) return false;
    if (range.$lte && booking.createdAt > range.$lte) return false;
  }
  return true;
}

function sortBookings(rows: Booking[], sort: Sort): Booking[] {
  const entries = Object.entries(sort as Record<string, number>);
  const [field, dir] = entries[0] ?? ["createdAt", -1];
  return [...rows].sort((a, b) => {
    const left =
      field === "confirmedAt"
        ? (a.confirmedAt?.getTime() ?? 0)
        : a.createdAt.getTime();
    const right =
      field === "confirmedAt"
        ? (b.confirmedAt?.getTime() ?? 0)
        : b.createdAt.getTime();
    return dir === 1 ? left - right : right - left;
  });
}

export async function createTestHarness(): Promise<TestHarness> {
  const trains = new Map<string, Train>();
  const bookings = new Map<string, Booking>();
  const payments = new Map<string, Payment>();
  const users = new Map<string, PublicUser>();
  const sentEmails: EmailMessage[] = [];

  let currentSession: SessionPayload | null = null;
  let transientConflictsRemaining = 0;
  let emailShouldFail = false;
  let validationResponder: (valId: string) => Promise<{
    status?: string;
    tran_id?: string;
    amount?: string | number;
    currency?: string;
    currency_type?: string;
  }> = async () => ({
    status: "VALID",
    tran_id: "",
    amount: "850.00",
    currency: "BDT",
  });

  setSessionResolver(async (req) => {
    const testRoleHeader = req.get("x-test-role");
    const testUserHeader = req.get("x-test-user-id");
    // Deliberately ignore request headers for role authority — only use currentSession!
    void testRoleHeader;
    void testUserHeader;
    return currentSession;
  });

  setTrainRepository({
    findPage: async (query, sort, skip, limit) => {
      const originRegex =
        query.origin && typeof query.origin === "object" && "$regex" in query.origin
          ? new RegExp((query.origin as { $regex: string }).$regex, "i")
          : null;
      const destRegex =
        query.destination &&
        typeof query.destination === "object" &&
        "$regex" in query.destination
          ? new RegExp((query.destination as { $regex: string }).$regex, "i")
          : null;

      let rows = [...trains.values()].filter((t) => {
        if (originRegex && !originRegex.test(t.origin)) return false;
        if (destRegex && !destRegex.test(t.destination)) return false;
        return true;
      });

      const entries = Object.entries(sort as Record<string, number>);
      const [sortField, sortDir] = entries[0] ?? ["departureTime", 1];
      rows = rows.sort((a, b) => {
        if (sortField === "fare.amountMinor") {
          return sortDir === 1
            ? a.fare.amountMinor - b.fare.amountMinor
            : b.fare.amountMinor - a.fare.amountMinor;
        }
        if (sortField === "createdAt") {
          return sortDir === 1
            ? a.createdAt.localeCompare(b.createdAt)
            : b.createdAt.localeCompare(a.createdAt);
        }
        return sortDir === 1
          ? a.departureTime.localeCompare(b.departureTime)
          : b.departureTime.localeCompare(a.departureTime);
      });

      return rows.slice(skip, skip + limit);
    },
    count: async (query) => {
      const originRegex =
        query.origin && typeof query.origin === "object" && "$regex" in query.origin
          ? new RegExp((query.origin as { $regex: string }).$regex, "i")
          : null;
      const destRegex =
        query.destination &&
        typeof query.destination === "object" &&
        "$regex" in query.destination
          ? new RegExp((query.destination as { $regex: string }).$regex, "i")
          : null;
      return [...trains.values()].filter((t) => {
        if (originRegex && !originRegex.test(t.origin)) return false;
        if (destRegex && !destRegex.test(t.destination)) return false;
        return true;
      }).length;
    },
    findById: async (trainId) => trains.get(trainId) ?? null,
    insert: async (train) => {
      trains.set(train._id, train);
      return train;
    },
    updateFields: async (trainId, input) => {
      const existing = trains.get(trainId);
      if (!existing) return null;
      const updated: Train = {
        ...existing,
        ...input,
        updatedAt: new Date().toISOString(),
      };
      trains.set(trainId, updated);
      return updated;
    },
  });

  setBookingRepository({
    insert: async (booking) => {
      for (const b of bookings.values()) {
        if (b.providerTransactionId === booking.providerTransactionId) {
          const err = new Error("E11000 duplicate key") as Error & { code: number };
          err.code = 11000;
          throw err;
        }
      }
      bookings.set(booking._id.toHexString(), booking);
      return booking;
    },
    findById: async (id) => bookings.get(id.toHexString()) ?? null,
    findPage: async (filter, sort, skip, limit) => {
      const matched = [...bookings.values()].filter((b) =>
        matchesFilter(b, filter)
      );
      return sortBookings(matched, sort).slice(skip, skip + limit);
    },
    count: async (filter) =>
      [...bookings.values()].filter((b) => matchesFilter(b, filter)).length,
    findLatestByUserId: async (userId) => {
      const own = [...bookings.values()]
        .filter((b) => b.userId === userId)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      return own[0] ?? null;
    },
    findByProviderTransactionId: async (tranId) =>
      [...bookings.values()].find(
        (b) => b.providerTransactionId === tranId
      ) ?? null,
    isDuplicateProviderTransactionId: (err) =>
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: unknown }).code === 11000,
  });

  setUserRepository({
    listUsers: async () => [...users.values()],
    findById: async (userId) => users.get(userId) ?? null,
    createUserWithRole: async (input) => {
      const exists = [...users.values()].some(
        (u) => u.email.toLowerCase() === input.email.toLowerCase()
      );
      if (exists) {
        return { status: "email_exists" };
      }
      const created: PublicUser = {
        id: new ObjectId().toHexString(),
        name: input.name,
        email: input.email,
        role: input.role,
        image: null,
      };
      users.set(created.id, created);
      return { status: "created", user: created };
    },
    updateRole: async (userId, role: Role) => {
      const existing = users.get(userId);
      if (!existing) return null;
      const updated = { ...existing, role };
      users.set(userId, updated);
      return updated;
    },
  });

  let txLock = Promise.resolve();

  setPaymentStore({
    findAllPayments: async () => [...payments.values()],
    findLatestPayment: async () => {
      const sorted = [...payments.values()].sort(
        (a, b) => b.receivedAt.getTime() - a.receivedAt.getTime()
      );
      return sorted[0] ?? null;
    },
    findBookingById: async (id) => bookings.get(id.toHexString()) ?? null,
    findBookingByTransactionId: async (tranId) =>
      [...bookings.values()].find(
        (b) => b.providerTransactionId === tranId
      ) ?? null,
    findPaymentByTransactionId: async (tranId) =>
      [...payments.values()].find(
        (p) => p.providerTransactionId === tranId
      ) ?? null,
    runInTransaction: async (work) => {
      // Simulate MongoDB snapshot transaction serialization + bounded retry
      const runAttempt = async (): Promise<Awaited<ReturnType<typeof work>>> => {
        const snapshotTrains = new Map(
          [...trains.entries()].map(([k, v]) => [k, { ...v }])
        );
        const snapshotBookings = new Map(
          [...bookings.entries()].map(([k, v]) => [k, { ...v }])
        );
        const snapshotPayments = new Map(
          [...payments.entries()].map(([k, v]) => [k, { ...v }])
        );

        const tx: PaymentTransactionContext = {
          insertPayment: async (payment) => {
            for (const existing of snapshotPayments.values()) {
              if (
                existing.providerTransactionId ===
                payment.providerTransactionId
              ) {
                const err = new Error("E11000 duplicate payment") as Error & {
                  code: number;
                };
                err.code = 11000;
                throw err;
              }
            }
            snapshotPayments.set(payment._id.toHexString(), payment);
          },
          tryReserveTrainSeats: async (trainId, quantity) => {
            const train = snapshotTrains.get(trainId);
            if (!train || train.confirmedCount + quantity > train.capacity) {
              return false;
            }
            snapshotTrains.set(trainId, {
              ...train,
              confirmedCount: train.confirmedCount + quantity,
            });
            return true;
          },
          markBookingTerminal: async ({
            bookingId,
            status,
            bookingReference,
            confirmedAt,
            refundNotice,
            totalPaid,
            paymentSucceededAt,
            now,
          }) => {
            const key = bookingId.toHexString();
            const booking = snapshotBookings.get(key);
            if (!booking || booking.status !== "PENDING_PAYMENT") {
              return false;
            }
            snapshotBookings.set(key, {
              ...booking,
              status,
              bookingReference,
              confirmedAt,
              refundNotice,
              totalPaid,
              paymentSucceededAt,
              updatedAt: now,
            });
            return true;
          },
        };

        try {
          const result = await work(tx);
          if (transientConflictsRemaining > 0) {
            transientConflictsRemaining -= 1;
            const err = new Error("WriteConflict") as Error & {
              code: number;
              errorLabels: string[];
            };
            err.code = 112;
            err.errorLabels = ["TransientTransactionError"];
            throw err;
          }

          // Commit snapshots atomically
          trains.clear();
          for (const [k, v] of snapshotTrains) trains.set(k, v);
          bookings.clear();
          for (const [k, v] of snapshotBookings) bookings.set(k, v);
          payments.clear();
          for (const [k, v] of snapshotPayments) payments.set(k, v);
          return result;
        } catch (err) {
          // Roll back on any error
          throw err;
        }
      };

      const executeSerialized = async () => {
        let attempts = 0;
        while (true) {
          attempts += 1;
          try {
            return await runAttempt();
          } catch (error) {
            const isTransient =
              typeof error === "object" &&
              error !== null &&
              "code" in error &&
              (error as { code?: unknown }).code === 112;
            if (isTransient && attempts < 5) {
              continue;
            }
            throw error;
          }
        }
      };

      const chained = txLock.then(executeSerialized, executeSerialized);
      txLock = chained.then(
        () => undefined,
        () => undefined
      );
      return chained;
    },
  });

  setSslCommerzFactory(() => ({
    init: async (data) => ({
      GatewayPageURL: `https://sandbox.sslcommerz.com/EasyCheckOut/${data.tran_id}`,
    }),
    validate: async ({ val_id }) => validationResponder(val_id),
  }));

  setEmailSender(async (message) => {
    if (emailShouldFail) {
      return { sent: false, reason: "SIMULATED_EMAIL_ERROR" };
    }
    sentEmails.push(message);
    return { sent: true };
  });

  process.env.SSLCOMMERZ_STORE_ID = "test_store";
  process.env.SSLCOMMERZ_STORE_PASS = "test_store_pass";
  process.env.SERVER_HOST_URL = "http://localhost:5000";
  process.env.CLIENT_HOST_URL = "http://localhost:3000";

  const server: Server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("Could not determine test server address");
  }
  const baseUrl = `http://127.0.0.1:${address.port}`;

  return {
    baseUrl,
    trains,
    bookings,
    payments,
    users,
    sentEmails,
    setSession: (session) => {
      currentSession = session;
    },
    setTransientConflictsBeforeCommit: (count) => {
      transientConflictsRemaining = count;
    },
    setEmailShouldFail: (fail) => {
      emailShouldFail = fail;
    },
    setValidationResponder: (fn) => {
      validationResponder = fn;
    },
    close: async () => {
      resetSessionResolver();
      resetTrainRepository();
      resetBookingRepository();
      resetUserRepository();
      resetPaymentStore();
      resetSslCommerzFactory();
      resetEmailSender();
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
      await disconnectFromMongoDB();
    },
  };
}
