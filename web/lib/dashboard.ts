import { fetchApi } from "@/lib/session"
import { BOOKING_STATUSES, type BookingStatus } from "@/lib/bookings"

export type DashboardTopTrain = {
  trainId: string
  name: string | null
  number: string | null
  origin: string | null
  destination: string | null
  confirmedBookings: number
  confirmedTickets: number
}

export type DashboardSummary = {
  generatedAt: string
  trains: {
    total: number
    totalCapacity: number
    confirmedTickets: number
    soldOut: number
    seatUtilizationPercent: number
  }
  bookings: {
    total: number
    byStatus: Record<BookingStatus, number>
    confirmedRevenue: {
      amountMinor: number
      currency: string
    }
  }
  recent: {
    days: number
    bookings: number
    confirmedBookings: number
  }
  topTrains: DashboardTopTrain[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0
}

function asCount(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0
    ? value
    : null
}

function asPercent(value: unknown): number | null {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 100
    ? value
    : null
}

function asNullableString(value: unknown): string | null | undefined {
  if (value === null || value === undefined) {
    return null
  }

  return isNonEmptyString(value) ? value : undefined
}

function normalizeStatusCounts(
  value: unknown
): Record<BookingStatus, number> | null {
  if (!isRecord(value)) {
    return null
  }

  const counts = {} as Record<BookingStatus, number>

  for (const status of BOOKING_STATUSES) {
    const raw = value[status]

    if (raw === undefined) {
      counts[status] = 0
      continue
    }

    const count = asCount(raw)
    if (count === null) {
      return null
    }

    counts[status] = count
  }

  return counts
}

function normalizeTopTrain(value: unknown): DashboardTopTrain | null {
  if (!isRecord(value)) {
    return null
  }

  const { trainId } = value
  const name = asNullableString(value.name)
  const number = asNullableString(value.number)
  const origin = asNullableString(value.origin)
  const destination = asNullableString(value.destination)
  const confirmedBookings = asCount(value.confirmedBookings)
  const confirmedTickets = asCount(value.confirmedTickets)

  if (
    !isNonEmptyString(trainId) ||
    name === undefined ||
    number === undefined ||
    origin === undefined ||
    destination === undefined ||
    confirmedBookings === null ||
    confirmedTickets === null
  ) {
    return null
  }

  return {
    trainId,
    name,
    number,
    origin,
    destination,
    confirmedBookings,
    confirmedTickets,
  }
}

/**
 * Maps the staff summary response into the shape the overview renders.
 * Responses that do not match the approved contract are rejected.
 */
export function normalizeDashboardSummary(
  value: unknown
): DashboardSummary | null {
  if (!isRecord(value)) {
    return null
  }

  const { generatedAt, trains, bookings, recent, topTrains } = value

  if (
    !isNonEmptyString(generatedAt) ||
    !isRecord(trains) ||
    !isRecord(bookings) ||
    !isRecord(recent) ||
    !Array.isArray(topTrains)
  ) {
    return null
  }

  const totalTrains = asCount(trains.total)
  const totalCapacity = asCount(trains.totalCapacity)
  const confirmedTickets = asCount(trains.confirmedTickets)
  const soldOut = asCount(trains.soldOut)
  const seatUtilizationPercent = asPercent(trains.seatUtilizationPercent)

  const bookingTotal = asCount(bookings.total)
  const byStatus = normalizeStatusCounts(bookings.byStatus)
  const confirmedRevenue = isRecord(bookings.confirmedRevenue)
    ? bookings.confirmedRevenue
    : null
  const confirmedRevenueMinor = confirmedRevenue
    ? asCount(confirmedRevenue.amountMinor)
    : null
  const confirmedRevenueCurrency = confirmedRevenue
    ? asNullableString(confirmedRevenue.currency)
    : undefined

  const recentDays = asCount(recent.days)
  const recentBookings = asCount(recent.bookings)
  const recentConfirmedBookings = asCount(recent.confirmedBookings)

  if (
    totalTrains === null ||
    totalCapacity === null ||
    confirmedTickets === null ||
    soldOut === null ||
    seatUtilizationPercent === null ||
    bookingTotal === null ||
    byStatus === null ||
    confirmedRevenueMinor === null ||
    confirmedRevenueCurrency === null ||
    confirmedRevenueCurrency === undefined ||
    recentDays === null ||
    recentBookings === null ||
    recentConfirmedBookings === null
  ) {
    return null
  }

  const normalizedTopTrains = topTrains.map(normalizeTopTrain)
  if (normalizedTopTrains.some((train) => train === null)) {
    return null
  }

  return {
    generatedAt,
    trains: {
      total: totalTrains,
      totalCapacity,
      confirmedTickets,
      soldOut,
      seatUtilizationPercent,
    },
    bookings: {
      total: bookingTotal,
      byStatus,
      confirmedRevenue: {
        amountMinor: confirmedRevenueMinor,
        currency: confirmedRevenueCurrency,
      },
    },
    recent: {
      days: recentDays,
      bookings: recentBookings,
      confirmedBookings: recentConfirmedBookings,
    },
    topTrains: normalizedTopTrains as DashboardTopTrain[],
  }
}

/**
 * Loads the read-only staff overview from the API with the forwarded session
 * cookie. Every call is request-scoped and never cached.
 */
export async function loadDashboardSummary(): Promise<{
  summary: DashboardSummary | null
  error: string | null
}> {
  try {
    const response = await fetchApi("/api/v1/admin/dashboard/summary")

    if (!response.ok) {
      return {
        summary: null,
        error: "Could not load the overview from the API. Try refreshing.",
      }
    }

    const body = await response.json().catch(() => null)
    const summary = normalizeDashboardSummary(body?.data)

    if (!summary) {
      return {
        summary: null,
        error: "The overview response was not in the expected format.",
      }
    }

    return { summary, error: null }
  } catch {
    return {
      summary: null,
      error:
        "Could not reach the API. Check that it is running, then try again.",
    }
  }
}
