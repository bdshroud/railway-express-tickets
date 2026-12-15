import { fetchApi } from "@/lib/session"
import { normalizeBooking, type BookingDetail } from "@/lib/bookings"

export type BookingPagination = {
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
  hasNext: boolean
}

function normalizePagination(value: unknown): BookingPagination | null {
  if (typeof value !== "object" || value === null) {
    return null
  }

  const p = value as Record<string, unknown>
  const { page, pageSize, totalItems, totalPages, hasNext } = p

  if (
    typeof page !== "number" ||
    !Number.isInteger(page) ||
    typeof pageSize !== "number" ||
    !Number.isInteger(pageSize) ||
    typeof totalItems !== "number" ||
    !Number.isInteger(totalItems) ||
    typeof totalPages !== "number" ||
    !Number.isInteger(totalPages) ||
    typeof hasNext !== "boolean"
  ) {
    return null
  }

  return { page, pageSize, totalItems, totalPages, hasNext }
}

/**
 * Loads bookings visible to the current session. Staff receive all bookings;
 * the API scopes passengers to their own.
 */
export async function loadBookings(
  page: number,
  pageSize: number,
  filters?: {
    status?: string
    trainId?: string
  }
): Promise<{
  bookings: BookingDetail[]
  pagination: BookingPagination | null
  error: string | null
}> {
  try {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    })
    if (filters?.status) {
      params.set("status", filters.status)
    }
    if (filters?.trainId) {
      params.set("trainId", filters.trainId)
    }

    const response = await fetchApi(`/api/v1/bookings?${params.toString()}`)

    if (!response.ok) {
      return {
        bookings: [],
        pagination: null,
        error: "Could not load bookings from the API. Try refreshing.",
      }
    }

    const body = await response.json().catch(() => null)
    const rows = Array.isArray(body?.data) ? body.data : []
    const bookings: BookingDetail[] = rows
      .map(normalizeBooking)
      .filter(
        (booking: BookingDetail | null): booking is BookingDetail =>
          booking !== null
      )

    return {
      bookings,
      pagination: normalizePagination(body?.pagination),
      error: null,
    }
  } catch {
    return {
      bookings: [],
      pagination: null,
      error:
        "Could not reach the API. Check that it is running, then try again.",
    }
  }
}

export type LoadSingleBookingResult =
  | { status: "found"; booking: BookingDetail }
  | { status: "unauthenticated" }
  | { status: "not_found" }
  | { status: "error"; message: string }

/**
 * Loads a single booking for the signed-in session. Returns `not_found` for
 * missing records or bookings owned by another passenger (BINV-014).
 */
export async function loadSingleBooking(
  bookingId: string
): Promise<LoadSingleBookingResult> {
  try {
    const response = await fetchApi(`/api/v1/bookings/${bookingId}`)

    if (response.status === 401) {
      return { status: "unauthenticated" }
    }
    if (response.status === 404 || response.status === 400) {
      return { status: "not_found" }
    }
    if (!response.ok) {
      return {
        status: "error",
        message: "Could not load this booking right now. Please try again.",
      }
    }

    const body = await response.json().catch(() => null)
    const booking = normalizeBooking(body?.booking)
    if (!booking) {
      return {
        status: "error",
        message: "The booking response was not in the expected format.",
      }
    }

    return { status: "found", booking }
  } catch {
    return {
      status: "error",
      message:
        "Could not reach the API. Check that it is running, then try again.",
    }
  }
}
