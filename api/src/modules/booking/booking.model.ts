import { ObjectId } from "mongodb";

import { db } from "../../config/db.ts";

/**
 * Approved MVP booking lifecycle states (DOMAIN_MODEL.md VO-014).
 * `PENDING_PAYMENT` is the unpaid state created at submission.
 */
export const BOOKING_STATUSES = [
  "PENDING_PAYMENT",
  "CONFIRMED",
  "PAID_UNCONFIRMED",
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export interface Ticket {
  passengerName: string;
}

export interface Money {
  amountMinor: number;
  currency: "BDT";
}

export interface RefundNotice {
  code: "REFUND_48H";
  shownAt: Date;
}

export interface Booking {
  _id: ObjectId;
  /** Better Auth user id. Strings never mix with ObjectIds (COLLECTION_SCHEMAS.md). */
  userId: string;
  trainId: ObjectId;
  /** Server-generated opaque correlation id for the future payment checkout. */
  providerTransactionId: string;
  status: BookingStatus;
  quantity: number;
  tickets: Ticket[];
  totalPaid: Money | null;
  bookingReference: string | null;
  paymentSucceededAt: Date | null;
  confirmedAt: Date | null;
  refundNotice: RefundNotice | null;
  createdAt: Date;
  updatedAt: Date;
}

export const bookingsCollection = db.collection<Booking>("bookings");
