import type { Metadata } from "next"

import { BookingList } from "@/components/dashboard/booking-list"
import { DashboardPageHeader } from "@/components/dashboard/page-header"
import { loadBookings } from "@/lib/booking-data"
import { isBookingStatus } from "@/lib/bookings"
import { requireRole } from "@/lib/session"
import { loadTrains } from "@/lib/train-data"

export const metadata: Metadata = {
  title: "Bookings",
}

// Booking data is never static: fetch it per request with the staff session.
export const dynamic = "force-dynamic"

const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  // UC-012 / PERM-006: staff-only view of every booking. Passengers use /dashboard/my-bookings.
  await requireRole(["OPERATOR", "ADMIN"], "/dashboard")

  const params = await searchParams
  const first = (val: string | string[] | undefined) =>
    Array.isArray(val) ? val[0] : val

  const pageParam = first(params.page)
  const page = Number.parseInt(pageParam ?? "1", 10)
  const safePage = Number.isFinite(page) && page > 0 ? page : 1

  const statusParam = first(params.status)
  const status = isBookingStatus(statusParam) ? statusParam : ""

  const trainIdParam = first(params.trainId)
  const trainId =
    typeof trainIdParam === "string" && OBJECT_ID_PATTERN.test(trainIdParam)
      ? trainIdParam
      : ""

  const [{ bookings, pagination, error }, { trains }] = await Promise.all([
    loadBookings(safePage, 10, {
      ...(status ? { status } : {}),
      ...(trainId ? { trainId } : {}),
    }),
    loadTrains(),
  ])

  return (
    <div className="mx-auto max-w-6xl">
      <DashboardPageHeader
        kicker="Operations"
        title="Bookings"
        description="All bookings in the system, shown newest first. This view is read-only; bookings are never edited, cancelled, or refunded here."
      />
      <BookingList
        bookings={bookings}
        trains={trains}
        pagination={pagination}
        initialStatus={status}
        initialTrainId={trainId}
        error={error}
      />
    </div>
  )
}
