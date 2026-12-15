import type { Role } from "../../lib/roles.ts";

/**
 * Data questions the chat can answer from the database. The intent decides
 * which scoped query runs; the language model never queries MongoDB itself.
 */
export type ChatDataIntent = "latest-booking" | "latest-payment" | "none";

function normalize(value: string) {
  return ` ${value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()} `;
}

function matchesAny(text: string, phrases: string[]) {
  return phrases.some((phrase) => text.includes(` ${phrase} `));
}

/**
 * A passenger can only ask about their own latest booking. Phrases that are
 * policy questions (change/cancel/refund my booking) are deliberately absent,
 * so they keep going through the FAQ path.
 */
const PASSENGER_BOOKING_PHRASES = [
  "my latest booking",
  "my last booking",
  "my recent booking",
  "my booking confirmation",
  "my booking reference",
  "my booking id",
  "my booking status",
  "my booking details",
  "where is my booking",
  "show my booking",
  "find my booking",
  "latest booking",
  "last booking",
  "recent booking",
  "booking confirmation",
  "booking reference",
  "booking id",
  "booking status",
  "confirmation number",
  "my latest ticket",
  "my ticket details",
  "my ticket status",
  "did i pay",
  "did i book",
  "what did i book",
  "which train did i book",
  "my transaction",
  "my transaction id",
  "my payment id",
  "my payment transaction",
  "transaction id",
  "payment id",
  "tran id",
  "last payment",
  "latest payment",
  "recent payment",
];

/** Staff may read the most recent payment transaction across the system. */
const STAFF_PAYMENT_PHRASES = [
  "latest payment",
  "last payment",
  "recent payment",
  "most recent payment",
  "last successful payment",
  "latest successful payment",
  "recent successful payment",
  "latest transaction",
  "last transaction",
  "recent transaction",
  "payment transaction id",
  "transaction id",
  "payment id",
  "tran id",
  "last paid",
  "latest paid",
  "recent paid",
  "last sslcommerz payment",
  "latest sslcommerz payment",
];

export function detectDataIntent(
  message: string,
  role: Role
): ChatDataIntent {
  const text = normalize(message);

  if (role === "PASSENGER") {
    return matchesAny(text, PASSENGER_BOOKING_PHRASES)
      ? "latest-booking"
      : "none";
  }

  return matchesAny(text, STAFF_PAYMENT_PHRASES)
    ? "latest-payment"
    : "none";
}
