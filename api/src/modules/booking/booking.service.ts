import { createHash } from "node:crypto";

import { ObjectId, type Filter, type Sort } from "mongodb";

import type { Role } from "../../lib/roles.ts";
import { UUID_V4_PATTERN } from "../../platform/contracts/constants.ts";
import trainService from "../train/train.service.ts";
import bookingRepository from "./booking.repository.ts";
import type { Booking, BookingStatus, Ticket } from "./booking.model.ts";

export const BOOKING_SORT_OPTIONS = [
  "createdAt:desc",
  "createdAt:asc",
  "confirmedAt:desc",
] as const;

export type BookingSort = (typeof BOOKING_SORT_OPTIONS)[number];

export function isBookingSort(value: unknown): value is BookingSort {
  return (
    typeof value === "string" &&
    (BOOKING_SORT_OPTIONS as readonly string[]).includes(value)
  );
}

export const isValidIdempotencyKey = (value: unknown): value is string =>
  typeof value === "string" && UUID_V4_PATTERN.test(value);

export interface BookingSubmission {
  /** Better Auth user id, taken from the verified session. */
  userId: string;
  trainId: string;
  quantity: number;
  tickets: Ticket[];
  idempotencyKey: string;
}

export type CreateBookingResult =
  | { status: "created"; booking: Booking }
  | { status: "replayed"; booking: Booking }
  | { status: "train_not_found" }
  | { status: "quantity_exceeds_availability"; remainingSeats: number }
  | { status: "idempotency_key_reuse" };

export interface BookingViewer {
  userId: string;
  role: Role;
}

export type GetBookingResult =
  | { status: "found"; booking: Booking }
  | { status: "forbidden_other_owner" }
  | { status: "not_found" };

export interface ListBookingsQuery {
  userId: string;
  role: Role;
  page: number;
  pageSize: number;
  trainId?: string;
  status?: BookingStatus;
  fromDate?: string;
  toDate?: string;
  filterUserId?: string;
  sort?: BookingSort;
}

export interface ListBookingsResult {
  bookings: Booking[];
  totalItems: number;
}

export interface BookingRepositoryPort {
  insert: (booking: Booking) => Promise<Booking>;
  findById: (bookingId: ObjectId) => Promise<Booking | null>;
  findPage: (
    filter: Filter<Booking>,
    sort: Sort,
    skip: number,
    limit: number
  ) => Promise<Booking[]>;
  count: (filter: Filter<Booking>) => Promise<number>;
  findLatestByUserId: (userId: string) => Promise<Booking | null>;
  findByProviderTransactionId: (
    providerTransactionId: string
  ) => Promise<Booking | null>;
  isDuplicateProviderTransactionId: (error: unknown) => boolean;
}

let activeRepository: BookingRepositoryPort = bookingRepository;

export function setBookingRepository(repo: BookingRepositoryPort): void {
  activeRepository = repo;
}

export function resetBookingRepository(): void {
  activeRepository = bookingRepository;
}

/**
 * The approved bookings schema has no separate idempotency-key field or
 * collection. Deriving the opaque provider transaction id from the technical
 * key lets the approved unique `providerTransactionId` index act as the
 * replay anchor without inventing a new collection or schema field.
 */
const providerTransactionIdFor = (
  userId: string,
  idempotencyKey: string
): string => {
  const digest = createHash("sha256")
    .update(`${userId}:${idempotencyKey.toLowerCase()}`)
    .digest("hex");

  return `txn_${digest.slice(0, 32)}`;
};

const sameTickets = (left: Ticket[], right: Ticket[]): boolean =>
  left.length === right.length &&
  left.every(
    (ticket, index) => ticket.passengerName === right[index]?.passengerName
  );

const existingSubmissionResult = (
  existing: Booking,
  input: BookingSubmission
): CreateBookingResult => {
  const sameSubmission =
    existing.userId === input.userId &&
    existing.trainId.toHexString() === input.trainId.toLowerCase() &&
    existing.quantity === input.quantity &&
    sameTickets(existing.tickets, input.tickets);

  return sameSubmission
    ? { status: "replayed", booking: existing }
    : { status: "idempotency_key_reuse" };
};

const createBooking = async (
  input: BookingSubmission
): Promise<CreateBookingResult> => {
  const providerTransactionId = providerTransactionIdFor(
    input.userId,
    input.idempotencyKey
  );

  // Check replay before availability so a retried accepted request keeps its
  // original outcome even if the displayed remaining-seat figure changed.
  const existing = await activeRepository.findByProviderTransactionId(
    providerTransactionId
  );
  if (existing) {
    return existingSubmissionResult(existing, input);
  }

  const train = await trainService.loadTrainById(input.trainId);
  if (!train) {
    return { status: "train_not_found" };
  }

  // Availability is advisory until payment succeeds (BINV-006). Nothing is
  // held or decremented here.
  const remainingSeats = Math.max(0, train.capacity - train.confirmedCount);
  if (input.quantity > remainingSeats) {
    return { status: "quantity_exceeds_availability", remainingSeats };
  }

  const now = new Date();
  const booking: Booking = {
    _id: new ObjectId(),
    userId: input.userId,
    trainId: new ObjectId(input.trainId),
    providerTransactionId,
    status: "PENDING_PAYMENT",
    quantity: input.quantity,
    tickets: input.tickets,
    totalPaid: null,
    bookingReference: null,
    paymentSucceededAt: null,
    confirmedAt: null,
    refundNotice: null,
    createdAt: now,
    updatedAt: now,
  };

  try {
    await activeRepository.insert(booking);
    return { status: "created", booking };
  } catch (error) {
    if (!activeRepository.isDuplicateProviderTransactionId(error)) {
      throw error;
    }

    // A concurrent request with the same key won the insert.
    const raced = await activeRepository.findByProviderTransactionId(
      providerTransactionId
    );
    if (!raced) {
      throw error;
    }

    return existingSubmissionResult(raced, input);
  }
};

function sortSpec(sort: BookingSort): Sort {
  switch (sort) {
    case "createdAt:desc":
      return { createdAt: -1 };
    case "createdAt:asc":
      return { createdAt: 1 };
    case "confirmedAt:desc":
      return { confirmedAt: -1, createdAt: -1 };
  }
}

const listBookings = async (
  query: ListBookingsQuery
): Promise<ListBookingsResult> => {
  const skip = (query.page - 1) * query.pageSize;
  const filter: Filter<Booking> = {};

  // Passengers are always scoped to their own session user id. Staff see all
  // (or may narrow by `filterUserId`).
  if (query.role === "PASSENGER") {
    filter.userId = query.userId;
  } else if (query.filterUserId) {
    filter.userId = query.filterUserId;
  }

  if (query.trainId) {
    filter.trainId = new ObjectId(query.trainId);
  }

  if (query.status) {
    filter.status = query.status;
  }

  if (query.fromDate || query.toDate) {
    const createdAtRange: { $gte?: Date; $lte?: Date } = {};
    if (query.fromDate) {
      createdAtRange.$gte = new Date(`${query.fromDate}T00:00:00.000+06:00`);
    }
    if (query.toDate) {
      createdAtRange.$lte = new Date(`${query.toDate}T23:59:59.999+06:00`);
    }
    filter.createdAt = createdAtRange;
  }

  const sort = query.sort ?? "createdAt:desc";

  const [bookings, totalItems] = await Promise.all([
    activeRepository.findPage(filter, sortSpec(sort), skip, query.pageSize),
    activeRepository.count(filter),
  ]);

  return { bookings, totalItems };
};

/**
 * Latest booking for one passenger. The caller must pass the verified session
 * user id, never a request-supplied id.
 */
const getLatestBookingForUser = (userId: string): Promise<Booking | null> =>
  activeRepository.findLatestByUserId(userId);

const getBooking = async (
  bookingId: string,
  viewer: BookingViewer
): Promise<GetBookingResult> => {
  if (!ObjectId.isValid(bookingId)) {
    return { status: "not_found" };
  }

  const booking = await activeRepository.findById(new ObjectId(bookingId));
  if (!booking) {
    return { status: "not_found" };
  }

  if (viewer.role === "PASSENGER" && booking.userId !== viewer.userId) {
    return { status: "forbidden_other_owner" };
  }

  return { status: "found", booking };
};

export default {
  createBooking,
  listBookings,
  getLatestBookingForUser,
  getBooking,
};
