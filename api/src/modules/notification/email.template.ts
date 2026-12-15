import type { Booking } from "../booking/booking.model.ts";
import type { Train } from "../train/train.model.ts";

export interface ConfirmationEmailContent {
  subject: string;
  text: string;
  html: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatBdt(amountMinor: number): string {
  return `BDT ${(amountMinor / 100).toFixed(2)}`;
}

/**
 * Generates confirmation email content directly from the committed booking and
 * train records (BINV-021, BINV-023, BINV-024, AC-UC-009-02, AC-UC-009-03).
 */
export function buildConfirmationEmailContent(
  booking: Booking,
  train: Train
): ConfirmationEmailContent {
  if (
    booking.status !== "CONFIRMED" ||
    !booking.bookingReference ||
    !booking.totalPaid
  ) {
    throw new Error(
      "Confirmation email can only be generated for CONFIRMED bookings."
    );
  }

  const totalFormatted = formatBdt(booking.totalPaid.amountMinor);
  const passengerNames = booking.tickets.map((ticket) => ticket.passengerName);
  const subject = `Booking confirmed (${booking.bookingReference}) — ${train.name}`;

  const text = [
    "Your Railway Express booking is confirmed.",
    "",
    `Booking reference: ${booking.bookingReference}`,
    `Train: ${train.name} (${train.number})`,
    `Route: ${train.origin} to ${train.destination}`,
    `Departure time: ${train.departureTime} (${train.timezone})`,
    `Arrival time: ${train.arrivalTime} (${train.timezone})`,
    `Total paid: ${totalFormatted}`,
    "Passengers:",
    ...passengerNames.map((name, index) => `  ${index + 1}. ${name}`),
    "",
    "Note: Confirmed bookings cannot be edited, cancelled, or refunded in the app.",
  ].join("\n");

  const passengerItems = passengerNames
    .map((name) => `<li>${escapeHtml(name)}</li>`)
    .join("");

  const html = [
    "<div style=\"font-family:Inter,Arial,sans-serif;color:#101E32;max-width:600px;margin:0 auto;padding:24px;border:1px solid #d9dee6;\">",
    "<h1 style=\"font-size:20px;margin:0 0 12px;\">Booking confirmed</h1>",
    `<p style="margin:0 0 16px;">Booking reference: <strong>${escapeHtml(booking.bookingReference)}</strong></p>`,
    "<table style=\"width:100%;border-collapse:collapse;margin-bottom:16px;\">",
    `<tr><td style="padding:6px 0;color:#4a586d;">Train</td><td style="padding:6px 0;"><strong>${escapeHtml(train.name)} (${escapeHtml(train.number)})</strong></td></tr>`,
    `<tr><td style="padding:6px 0;color:#4a586d;">Route</td><td style="padding:6px 0;">${escapeHtml(train.origin)} &rarr; ${escapeHtml(train.destination)}</td></tr>`,
    `<tr><td style="padding:6px 0;color:#4a586d;">Departure</td><td style="padding:6px 0;">${escapeHtml(train.departureTime)} (${escapeHtml(train.timezone)})</td></tr>`,
    `<tr><td style="padding:6px 0;color:#4a586d;">Arrival</td><td style="padding:6px 0;">${escapeHtml(train.arrivalTime)} (${escapeHtml(train.timezone)})</td></tr>`,
    `<tr><td style="padding:6px 0;color:#4a586d;">Total paid</td><td style="padding:6px 0;"><strong>${escapeHtml(totalFormatted)}</strong></td></tr>`,
    "</table>",
    "<p style=\"margin:0 0 8px;font-weight:600;\">Passengers</p>",
    `<ol style="margin:0 0 16px;padding-left:20px;">${passengerItems}</ol>`,
    "<p style=\"margin:0;font-size:12px;color:#4a586d;\">Confirmed bookings cannot be edited, cancelled, or refunded in the app.</p>",
    "</div>",
  ].join("");

  return { subject, text, html };
}
