export const BOOKING_STATUSES = [
  "PENDING_PAYMENT",
  "CONFIRMED",
  "PAID_UNCONFIRMED",
] as const

export const APPROVED_REFUND_NOTICE_MESSAGE =
  "Ticket is not available anymore. Your money will be refunded in 48 hours." as const

export type BookingStatus = (typeof BOOKING_STATUSES)[number]

export type BookingTicket = {
  passengerName: string
}

export type BookingMoney = {
  amountMinor: number
  currency: string
}

export type BookingRefundNotice = {
  code: "REFUND_48H"
  message: string
}

export type BookingDetail = {
  id: string
  userId: string
  trainId: string
  status: BookingStatus
  quantity: number
  tickets: BookingTicket[]
  bookingReference: string | null
  totalPaid: BookingMoney | null
  refundNotice: BookingRefundNotice | null
  confirmedAt: string | null
  createdAt: string
  updatedAt: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0
}

export function isBookingStatus(value: unknown): value is BookingStatus {
  return (
    typeof value === "string" &&
    (BOOKING_STATUSES as readonly string[]).includes(value)
  )
}

function normalizeTicket(value: unknown): BookingTicket | null {
  if (!isRecord(value) || !isNonEmptyString(value.passengerName)) {
    return null
  }

  return { passengerName: value.passengerName }
}

function normalizeMoney(value: unknown): BookingMoney | null {
  if (!isRecord(value)) {
    return null
  }

  const { amountMinor, currency } = value
  if (
    typeof amountMinor !== "number" ||
    !Number.isSafeInteger(amountMinor) ||
    amountMinor < 0 ||
    typeof currency !== "string"
  ) {
    return null
  }

  return { amountMinor, currency }
}

function normalizeRefundNotice(value: unknown): BookingRefundNotice | null {
  if (!isRecord(value)) {
    return null
  }

  const { code, message } = value
  if (code !== "REFUND_48H" || !isNonEmptyString(message)) {
    return null
  }

  return { code, message }
}

/**
 * Maps one booking API row into the shape the payment page renders. Rows that
 * do not match the approved booking contract are dropped.
 */
export function normalizeBooking(value: unknown): BookingDetail | null {
  if (!isRecord(value)) {
    return null
  }

  const {
    id,
    userId,
    trainId,
    status,
    quantity,
    tickets,
    bookingReference,
    totalPaid,
    refundNotice,
    confirmedAt,
    createdAt,
    updatedAt,
  } = value

  if (
    !isNonEmptyString(id) ||
    !isNonEmptyString(userId) ||
    !isNonEmptyString(trainId) ||
    !isBookingStatus(status) ||
    typeof quantity !== "number" ||
    !Number.isSafeInteger(quantity) ||
    quantity < 1 ||
    !Array.isArray(tickets)
  ) {
    return null
  }

  const normalizedTickets = tickets.map(normalizeTicket)
  if (
    normalizedTickets.some((ticket) => ticket === null) ||
    normalizedTickets.length !== quantity
  ) {
    return null
  }

  const money = totalPaid === null ? null : normalizeMoney(totalPaid)
  if (totalPaid !== null && money === null) {
    return null
  }

  const notice =
    refundNotice === null || refundNotice === undefined
      ? null
      : normalizeRefundNotice(refundNotice)
  if (notice === null && refundNotice !== null && refundNotice !== undefined) {
    return null
  }

  if (
    !isNonEmptyString(createdAt) ||
    !isNonEmptyString(updatedAt) ||
    (bookingReference !== null && !isNonEmptyString(bookingReference)) ||
    (confirmedAt !== null && !isNonEmptyString(confirmedAt))
  ) {
    return null
  }

  return {
    id,
    userId,
    trainId,
    status,
    quantity,
    tickets: normalizedTickets as BookingTicket[],
    bookingReference,
    totalPaid: money,
    refundNotice: notice,
    confirmedAt,
    createdAt,
    updatedAt,
  }
}

export function normalizeBookingResponse(value: unknown): BookingDetail | null {
  if (!isRecord(value)) {
    return null
  }

  return normalizeBooking(value.booking)
}

export function formatBookingStatus(status: BookingStatus) {
  switch (status) {
    case "PENDING_PAYMENT":
      return "Pending payment"
    case "CONFIRMED":
      return "Confirmed"
    case "PAID_UNCONFIRMED":
      return "Paid, unconfirmed"
  }
}
