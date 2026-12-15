import type { Metadata } from "next"

import { DashboardPageHeader } from "@/components/dashboard/page-header"
import {
  PassengerBookings,
  type PassengerBookingRow,
} from "@/components/dashboard/passenger-bookings"
import { loadBookings, type BookingPagination } from "@/lib/booking-data"
import { requireRole } from "@/lib/session"
import { loadTrains } from "@/lib/train-data"
import type { TrainListItem } from "@/lib/trains"

export const metadata: Metadata = {
  title: "My bookings",
}

// The list is per-session data, so it is never statically cached.
export const dynamic = "force-dynamic"

const PAGE_SIZE = 20

async function loadPassengerBookings(page: number): Promise<{
  bookings: PassengerBookingRow[]
  pagination: BookingPagination | null
  error: string | null
}> {
  const [bookingsResult, trainResult] = await Promise.all([
    loadBookings(page, PAGE_SIZE),
    loadTrains(),
  ])

  if (bookingsResult.error) {
    return {
      bookings: [],
      pagination: null,
      error: bookingsResult.error,
    }
  }

  const trainsById = new Map<string, TrainListItem>(
    trainResult.trains.map((train) => [train.id, train])
  )

  return {
    bookings: bookingsResult.bookings.map((booking) => ({
      booking,
      train: trainsById.get(booking.trainId) ?? null,
    })),
    pagination: bookingsResult.pagination,
    error: null,
  }
}

export default async function MyBookingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  // UC-010: only the signed-in Passenger may open their own booking history.
  await requireRole(["PASSENGER"], "/dashboard")

  const params = await searchParams
  const pageParam = Array.isArray(params.page) ? params.page[0] : params.page
  const parsedPage = Number.parseInt(pageParam ?? "1", 10)
  const safePage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1

  const { bookings, pagination, error } = await loadPassengerBookings(safePage)

  return (
    <div className="mx-auto max-w-6xl">
      <DashboardPageHeader
        kicker="Your travel"
        title="My bookings"
        description="Your bookings on this account, with the booking reference, train details, passenger names, total paid, and status."
      />

      <PassengerBookings
        bookings={bookings}
        pagination={pagination}
        error={error}
      />
    </div>
  )
}
