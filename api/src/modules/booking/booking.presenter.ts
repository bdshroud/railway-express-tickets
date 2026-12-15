import {
  REFUND_NOTICE_CODE,
  REFUND_NOTICE_MESSAGE,
} from "../../platform/contracts/constants.ts";
import type { Booking } from "./booking.model.ts";

/** Maps a persisted booking to the public API shape. */
export function toPublicBooking(booking: Booking) {
  return {
    id: booking._id.toHexString(),
    userId: booking.userId,
    trainId: booking.trainId.toHexString(),
    status: booking.status,
    quantity: booking.quantity,
    tickets: booking.tickets,
    bookingReference: booking.bookingReference,
    totalPaid: booking.totalPaid,
    // Generated from the approved constant, never stored as database text.
    refundNotice:
      booking.status === "PAID_UNCONFIRMED"
        ? { code: REFUND_NOTICE_CODE, message: REFUND_NOTICE_MESSAGE }
        : null,
    confirmedAt: booking.confirmedAt?.toISOString() ?? null,
    createdAt: booking.createdAt.toISOString(),
    updatedAt: booking.updatedAt.toISOString(),
  };
}
