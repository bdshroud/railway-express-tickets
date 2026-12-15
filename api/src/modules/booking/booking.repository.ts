import { ObjectId, type Filter, type Sort } from "mongodb";

import { bookingsCollection, type Booking } from "./booking.model.ts";

const insert = async (booking: Booking): Promise<Booking> => {
  await bookingsCollection.insertOne(booking);
  return booking;
};

const findById = (bookingId: ObjectId): Promise<Booking | null> =>
  bookingsCollection.findOne({ _id: bookingId });

/** Page of bookings matching the caller's scoped filter and allowlisted sort. */
const findPage = (
  filter: Filter<Booking>,
  sort: Sort,
  skip: number,
  limit: number
): Promise<Booking[]> =>
  bookingsCollection
    .find(filter)
    .sort(sort)
    .skip(skip)
    .limit(limit)
    .toArray();

const count = (filter: Filter<Booking>): Promise<number> =>
  bookingsCollection.countDocuments(filter);

/** Newest booking for one owner. Used only with a session-derived user id. */
const findLatestByUserId = (userId: string): Promise<Booking | null> =>
  bookingsCollection.findOne({ userId }, { sort: { createdAt: -1 } });

const findByProviderTransactionId = (
  providerTransactionId: string
): Promise<Booking | null> =>
  bookingsCollection.findOne({ providerTransactionId });

/**
 * MongoDB duplicate-key error for the approved unique index on
 * `bookings.providerTransactionId`.
 */
const isDuplicateProviderTransactionId = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: unknown }).code === 11000;

export default {
  insert,
  findById,
  findPage,
  count,
  findLatestByUserId,
  findByProviderTransactionId,
  isDuplicateProviderTransactionId,
};
