export type TrainListItem = {
  id: string
  name: string
  number: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
  timezone: string
  fareMinor: number
  currency: string
  capacity: number
  remainingSeats: number
  confirmedCount: number
}

export type TrainAvailability = {
  trainId: string
  capacity: number
  remainingSeats: number
  advisory: boolean
  note: string
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0
}

/**
 * Maps one `GET /api/v1/trains` or `GET /api/v1/trains/{trainId}` row into the
 * shape the UI renders. Supports canonical `id` + `remainingSeats` as well as
 * legacy `_id` + `confirmedCount`.
 */
export function normalizeTrain(value: unknown): TrainListItem | null {
  if (typeof value !== "object" || value === null) {
    return null
  }

  const row = value as Record<string, unknown>
  const {
    id,
    _id,
    name,
    number,
    origin,
    destination,
    departureTime,
    arrivalTime,
    timezone,
    fare,
    capacity,
    remainingSeats,
    confirmedCount,
  } = row

  const trainId = isNonEmptyString(id) ? id : isNonEmptyString(_id) ? _id : null

  if (
    !trainId ||
    !isNonEmptyString(name) ||
    !isNonEmptyString(number) ||
    !isNonEmptyString(origin) ||
    !isNonEmptyString(destination) ||
    !isNonEmptyString(departureTime) ||
    !isNonEmptyString(arrivalTime) ||
    typeof fare !== "object" ||
    fare === null
  ) {
    return null
  }

  const { amountMinor, currency } = fare as Record<string, unknown>
  if (
    typeof amountMinor !== "number" ||
    !Number.isSafeInteger(amountMinor) ||
    amountMinor <= 0 ||
    typeof currency !== "string"
  ) {
    return null
  }

  const resolvedCapacity =
    typeof capacity === "number" && Number.isSafeInteger(capacity) && capacity > 0
      ? capacity
      : 100

  let resolvedRemaining: number
  if (
    typeof remainingSeats === "number" &&
    Number.isSafeInteger(remainingSeats) &&
    remainingSeats >= 0
  ) {
    resolvedRemaining = Math.min(resolvedCapacity, remainingSeats)
  } else if (
    typeof confirmedCount === "number" &&
    Number.isSafeInteger(confirmedCount) &&
    confirmedCount >= 0
  ) {
    resolvedRemaining = Math.max(0, resolvedCapacity - confirmedCount)
  } else {
    resolvedRemaining = resolvedCapacity
  }

  return {
    id: trainId,
    name,
    number,
    origin,
    destination,
    departureTime,
    arrivalTime,
    timezone: isNonEmptyString(timezone) ? timezone : "Asia/Dhaka",
    fareMinor: amountMinor,
    currency,
    capacity: resolvedCapacity,
    remainingSeats: resolvedRemaining,
    confirmedCount: Math.max(0, resolvedCapacity - resolvedRemaining),
  }
}

export function normalizeAvailability(value: unknown): TrainAvailability | null {
  if (typeof value !== "object" || value === null) {
    return null
  }

  const row = value as Record<string, unknown>
  const { trainId, capacity, remainingSeats, advisory, note } = row

  if (
    !isNonEmptyString(trainId) ||
    typeof capacity !== "number" ||
    !Number.isSafeInteger(capacity) ||
    capacity < 1 ||
    typeof remainingSeats !== "number" ||
    !Number.isSafeInteger(remainingSeats) ||
    remainingSeats < 0 ||
    typeof advisory !== "boolean" ||
    !isNonEmptyString(note)
  ) {
    return null
  }

  return {
    trainId,
    capacity,
    remainingSeats,
    advisory,
    note,
  }
}

/** Renders minor units as `BDT 850.50`. */
export function formatFare(amountMinor: number, currency = "BDT") {
  return `${currency} ${(amountMinor / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}
