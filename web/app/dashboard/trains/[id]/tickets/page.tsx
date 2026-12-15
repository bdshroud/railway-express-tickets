import type { Metadata } from "next"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { AlertCircle, ArrowLeft, Info, TrainFront } from "lucide-react"

import { DashboardPageHeader } from "@/components/dashboard/page-header"
import { TrainTickets } from "@/components/dashboard/train-tickets"
import { normalizeBooking, type BookingDetail } from "@/lib/bookings"
import { fetchApi, requireRole } from "@/lib/session"
import { loadTrain } from "@/lib/train-data"
import { formatFare } from "@/lib/trains"

export const metadata: Metadata = {
  title: "Tickets",
}

// Tickets change as bookings and payments are processed.
export const dynamic = "force-dynamic"

const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/

type TrainTicketsPageProps = {
  params: Promise<{ id: string }>
}

async function loadTrainBookings(trainId: string): Promise<{
  bookings: BookingDetail[]
  totalItems: number
  error: string | null
}> {
  let response: Response
  try {
    response = await fetchApi(
      `/api/v1/bookings/train/${trainId}?page=1&pageSize=100`
    )
  } catch {
    return {
      bookings: [],
      totalItems: 0,
      error:
        "Could not reach the API. Check that it is running, then try again.",
    }
  }

  // Keep redirects outside the fetch try/catch so their control-flow errors
  // are never swallowed as a network failure.
  if (response.status === 401) {
    redirect("/sign-in")
  }
  if (response.status === 403) {
    redirect("/dashboard")
  }
  if (!response.ok) {
    return {
      bookings: [],
      totalItems: 0,
      error: "Could not load tickets for this train. Try refreshing.",
    }
  }

  const body = await response.json().catch(() => null)
  const rows: unknown[] = Array.isArray(body?.data) ? body.data : []
  const bookings = rows
    .map(normalizeBooking)
    .filter((booking): booking is BookingDetail => booking !== null)

  if (rows.length > 0 && bookings.length === 0) {
    return {
      bookings: [],
      totalItems: 0,
      error: "The booking response was not in the expected format.",
    }
  }

  const totalItems =
    typeof body?.pagination?.totalItems === "number" &&
    Number.isSafeInteger(body.pagination.totalItems) &&
    body.pagination.totalItems >= 0
      ? body.pagination.totalItems
      : bookings.length

  return { bookings, totalItems, error: null }
}

export default async function TrainTicketsPage({
  params,
}: TrainTicketsPageProps) {
  // Tickets are staff-only, like the trains page.
  await requireRole(["OPERATOR", "ADMIN"], "/")

  const { id } = await params
  if (!OBJECT_ID_PATTERN.test(id)) {
    notFound()
  }

  const [trainResult, bookingsResult] = await Promise.all([
    loadTrain(id),
    loadTrainBookings(id),
  ])
  const train = trainResult.train

  return (
    <div className="mx-auto max-w-6xl">
      <Link
        href="/dashboard/trains"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-navy/65 transition-colors hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to trains
      </Link>

      <div className="mt-5">
        <DashboardPageHeader
          kicker="Operations"
          title={train ? `${train.name} tickets` : "Train tickets"}
          description={
            train
              ? `Bookings and passenger names for ${train.number} (${train.origin} to ${train.destination}). Read-only: tickets are never edited, cancelled, or refunded here.`
              : "Bookings and passenger names for this train. Read-only: tickets are never edited, cancelled, or refunded here."
          }
        />
      </div>

      {train ? (
        <>
          <dl className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border border-navy/10 bg-white px-5 py-4 text-sm">
            <div className="flex items-center gap-2 text-navy">
              <TrainFront className="size-4 text-navy/60" aria-hidden="true" />
              <dt className="text-navy/60">Train</dt>
              <dd className="font-medium">
                {train.number} · {train.origin} → {train.destination}
              </dd>
            </div>
            <div>
              <dt className="inline text-navy/60">Schedule </dt>
              <dd className="inline font-medium text-navy">
                {train.departureTime} – {train.arrivalTime}
              </dd>
            </div>
            <div>
              <dt className="inline text-navy/60">Fare </dt>
              <dd className="inline font-medium text-navy">
                {formatFare(train.fareMinor, train.currency)}
              </dd>
            </div>
          </dl>

          <TrainTickets
            train={train}
            bookings={bookingsResult.bookings}
            totalItems={bookingsResult.totalItems}
            error={bookingsResult.error}
          />
        </>
      ) : trainResult.error ? (
        <div
          role="alert"
          className="mt-8 flex items-start gap-2.5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{trainResult.error}</p>
        </div>
      ) : (
        notFound()
      )}

      <div className="mt-6 flex items-start gap-3 border border-navy/15 bg-cream/60 p-4 text-sm text-navy/80">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          Staff see every booking for this train. Passengers only see their own
          bookings, and no screen can edit or cancel a confirmed booking.
        </p>
      </div>
    </div>
  )
}
