import { logEvent } from "../../platform/logging/logger.ts";
import type { Booking } from "../booking/booking.model.ts";
import userService from "../identity/user.service.ts";
import type { Train } from "../train/train.model.ts";
import { sendEmail } from "./email.adapter.ts";
import { buildConfirmationEmailContent } from "./email.template.ts";

/**
 * Dispatches a confirmation email strictly after commit and only for
 * newly `CONFIRMED` bookings (AC-UC-009-01..04). Delivery failures are logged
 * and never rolled back or retried via an outbox (AMB-003).
 */
async function sendBookingConfirmationEmail(params: {
  booking: Booking;
  train: Train;
  requestId?: string;
}): Promise<void> {
  const { booking, train, requestId } = params;
  if (booking.status !== "CONFIRMED") {
    return;
  }

  const bookingId = booking._id.toHexString();
  logEvent("info", "confirmation_email_requested", requestId, {
    bookingId,
    bookingReference: booking.bookingReference,
  });

  try {
    const user = await userService.findById(booking.userId);
    if (!user?.email) {
      logEvent("warn", "email_send_failed", requestId, {
        bookingId,
        reason: "RECIPIENT_NOT_FOUND",
      });
      return;
    }

    const content = buildConfirmationEmailContent(booking, train);
    const result = await sendEmail({
      to: user.email,
      ...content,
    });

    if (!result.sent) {
      logEvent("warn", "email_send_failed", requestId, {
        bookingId,
        reason: result.reason ?? "PROVIDER_REJECTED",
      });
    }
  } catch (error) {
    logEvent("error", "email_send_failed", requestId, {
      bookingId,
      reason: error instanceof Error ? error.message : "UNKNOWN_ERROR",
    });
  }
}

export default {
  sendBookingConfirmationEmail,
};
