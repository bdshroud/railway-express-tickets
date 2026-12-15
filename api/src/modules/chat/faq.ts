export type FaqEntry = {
  id: string;
  question: string;
  answer: string;
  /** Lowercase words or phrases used to match a user message. */
  keywords: string[];
};

/**
 * Sample FAQ used to ground chat answers in product policy.
 *
 * Most answers come from `docs/domain/BUSINESS_RULES.md` (no cancellation or
 * refund workflow in MVP, SSLCommerz in BDT, fixed capacity of 100, etc.).
 * The `operating-hours` entry is sample product input and is not in the docs
 * yet; confirm it before treating it as an approved policy.
 */
export const FAQ_ENTRIES: FaqEntry[] = [
  {
    id: "refunds-cancellation",
    question: "Can I cancel my booking or get a refund?",
    answer:
      "Cancellation and refunds are not available in the app. Confirmed bookings cannot be cancelled, edited, refunded, or deleted. The only refund case is when payment succeeds but tickets are no longer available: the booking is not confirmed and the app shows \"Ticket is not available anymore. Your money will be refunded in 48 hours.\" That refund is handled manually outside the app.",
    keywords: [
      "refund",
      "refunds",
      "money back",
      "cancel",
      "cancellation",
      "cancel ticket",
      "cancel booking",
      "return ticket",
    ],
  },
  {
    id: "payment-methods",
    question: "How can I pay for a ticket?",
    answer:
      "Payments are made online through SSLCommerz in BDT (Bangladeshi Taka). The app never collects your card details directly.",
    keywords: [
      "pay",
      "payment",
      "payment method",
      "sslcommerz",
      "card",
      "credit card",
      "debit card",
      "bdt",
      "taka",
    ],
  },
  {
    id: "ticket-limit",
    question: "How many tickets can I buy?",
    answer:
      "There is no per-person ticket limit. You can buy multiple tickets in one booking, up to the remaining seats shown for that train. Enter one passenger name for every ticket, including tickets for other people.",
    keywords: [
      "how many tickets",
      "ticket limit",
      "per person",
      "multiple tickets",
      "buy for others",
      "another person",
      "quantity",
    ],
  },
  {
    id: "seat-selection",
    question: "Can I choose a seat, coach, or class?",
    answer:
      "Seat selection, seat numbers, classes, and coaches are not available in this MVP. A ticket is for the train and fare shown; no specific seat is assigned.",
    keywords: [
      "seat number",
      "seat selection",
      "choose seat",
      "select seat",
      "coach",
      "class",
      "window seat",
      "seat class",
    ],
  },
  {
    id: "availability",
    question: "Are the remaining seats guaranteed?",
    answer:
      "Each train has a fixed capacity of 100 seats. Remaining seats shown before payment are advisory, not guaranteed. Availability is checked again when payment succeeds. If seats are no longer available, the booking is not confirmed and the refund notice is shown.",
    keywords: [
      "seats left",
      "remaining seats",
      "seats available",
      "capacity",
      "sold out",
      "100 seats",
      "availability",
      "how many seats",
    ],
  },
  {
    id: "train-times",
    question: "What timezone are train times shown in?",
    answer:
      "All train departure and arrival times are shown in Bangladesh time. Fares and paid amounts are shown in BDT.",
    keywords: [
      "timezone",
      "time zone",
      "what time",
      "bangladesh time",
      "departure time",
      "arrival time",
    ],
  },
  {
    id: "operating-hours",
    question: "Do trains run after midnight?",
    answer:
      "Trains do not operate between midnight and 6:00 AM. Please choose a departure outside that window.",
    keywords: [
      "midnight",
      "after midnight",
      "6am",
      "6 am",
      "6:00 am",
      "night train",
      "late night",
      "operating hours",
    ],
  },
  {
    id: "confirmation-email",
    question: "Will I get a confirmation email?",
    answer:
      "Yes. After a booking is confirmed, a confirmation email is sent to the email address on your account. It includes the booking reference, train details, passenger names, and total paid.",
    keywords: [
      "email",
      "confirmation email",
      "booking confirmation",
      "booking reference",
      "ticket reference",
      "confirmation",
    ],
  },
  {
    id: "booking-changes",
    question: "Can I change my booking after payment?",
    answer:
      "No. Confirmed bookings cannot be edited, cancelled, refunded, or deleted in this MVP. Please review the train and passenger names carefully before paying.",
    keywords: [
      "change booking",
      "edit booking",
      "modify booking",
      "change name",
      "change train",
      "reschedule",
    ],
  },
  {
    id: "staff-bookings",
    question: "Can staff book or change a ticket for me?",
    answer:
      "No. Staff cannot create or amend bookings. Passengers book their own tickets through the app.",
    keywords: [
      "staff booking",
      "book for me",
      "operator booking",
      "admin booking",
      "staff create booking",
      "amend booking",
    ],
  },
];

function normalize(value: string) {
  return ` ${value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()} `;
}

/** Returns the best-matching FAQ entries for a message, or an empty list. */
export function findMatchingFaqs(message: string, limit = 2): FaqEntry[] {
  const text = normalize(message);

  return FAQ_ENTRIES.map((entry) => {
    const score = entry.keywords.reduce((total, keyword) => {
      return text.includes(normalize(keyword)) ? total + 1 : total;
    }, 0);

    return { entry, score };
  })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ entry }) => entry);
}
