import type { Db } from "mongodb";

import { db as defaultDb } from "../../config/db.ts";

export interface IndexReport {
  collection: string;
  name: string;
}

/**
 * Ensures application indexes matching `docs/database/INDEX_STRATEGY.md` section 4.
 * Better Auth collections (`user`, `session`, `account`, `verification`) are
 * managed by the Better Auth MongoDB adapter and are intentionally left untouched.
 * No TTL indexes are created on any collection (IDX-P-005).
 */
export async function ensureApplicationIndexes(
  database: Db = defaultDb
): Promise<IndexReport[]> {
  const results: IndexReport[] = [];

  const trains = database.collection("trains");
  results.push({
    collection: "trains",
    name: await trains.createIndex(
      { origin: 1, destination: 1, departureTime: 1 },
      { name: "trains_origin_destination_departureTime_idx" }
    ),
  });

  const bookings = database.collection("bookings");
  results.push(
    {
      collection: "bookings",
      name: await bookings.createIndex(
        { providerTransactionId: 1 },
        { unique: true, name: "bookings_providerTransactionId_uidx" }
      ),
    },
    {
      collection: "bookings",
      name: await bookings.createIndex(
        { userId: 1, createdAt: -1 },
        { name: "bookings_userId_createdAt_idx" }
      ),
    },
    {
      collection: "bookings",
      name: await bookings.createIndex(
        { trainId: 1, status: 1 },
        { name: "bookings_trainId_status_idx" }
      ),
    },
    {
      collection: "bookings",
      name: await bookings.createIndex(
        { status: 1, createdAt: -1 },
        { name: "bookings_status_createdAt_idx" }
      ),
    },
    {
      collection: "bookings",
      name: await bookings.createIndex(
        { createdAt: -1 },
        { name: "bookings_createdAt_desc_idx" }
      ),
    },
    {
      collection: "bookings",
      name: await bookings.createIndex(
        { bookingReference: 1 },
        {
          unique: true,
          partialFilterExpression: { bookingReference: { $type: "string" } },
          name: "bookings_bookingReference_uidx",
        }
      ),
    }
  );

  const payments = database.collection("payments");
  results.push(
    {
      collection: "payments",
      name: await payments.createIndex(
        { providerTransactionId: 1 },
        { unique: true, name: "payments_providerTransactionId_uidx" }
      ),
    },
    {
      collection: "payments",
      name: await payments.createIndex(
        { bookingId: 1 },
        { name: "payments_bookingId_idx" }
      ),
    }
  );

  return results;
}
