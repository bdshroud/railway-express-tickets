import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import {
  AlertCircle,
  ArrowLeft,
  CreditCard,
  Info,
  TrainFront,
  Users,
} from "lucide-react"

import { DashboardPageHeader } from "@/components/dashboard/page-header"
import { loadSingleBooking } from "@/lib/booking-data"
import {
  formatBookingStatus,
  type BookingStatus,
} from "@/lib/bookings"
import { requireRole } from "@/lib/session"
import { loadTrain } from "@/lib/train-data"
import { formatFare } from "@/lib/trains"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Booking details",
}

export const dynamic = "force-dynamic"

const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/

function formatTimestamp(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }

  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Dhaka",
  }).format(date)
}

function statusClasses(status: BookingStatus) {
  switch (status) {
    case "PENDING_PAYMENT":
      return "border-amber-300 bg-amber-50 text-amber-900"
    case "CONFIRMED":
      return "border-lime/60 bg-lime/15 text-navy"
    case "PAID_UNCONFIRMED":
      return "border-red-300 bg-red-50 text-red-800"
  }
}

type BookingDetailPageProps = {
  params: Promise<{ bookingId: string }>
}

export default async function PassengerBookingDetailPage({
  params,
}: BookingDetailPageProps) {
  // UC-010: only the signed-in Passenger may open their own booking detail.
  await requireRole(["PASSENGER"], "/dashboard")

  const { bookingId } = await params
  if (!OBJECT_ID_PATTERN.test(bookingId)) {
    notFound()
  }

  const bookingResult = await loadSingleBooking(bookingId)
  if (bookingResult.status === "not_found") {
    notFound()
  }

  if (bookingResult.status === "unauthenticated") {
    notFound()
  }

  if (bookingResult.status === "error") {
    return (
      <div className="mx-auto max-w-4xl">
        <Link
          href="/dashboard/my-bookings"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-navy/65 transition-colors hover:text-navy"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to my bookings
        </Link>
        <div
          role="alert"
          className="mt-6 flex items-start gap-2.5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{bookingResult.message}</p>
        </div>
      </div>
    )
  }

  const booking = bookingResult.booking
  const { train } = await loadTrain(booking.trainId)

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        href="/dashboard/my-bookings"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-navy/65 transition-colors hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to my bookings
      </Link>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <DashboardPageHeader
          kicker="Your travel"
          title={booking.bookingReference ?? "Booking details"}
          description="Ticket and payment record for this booking."
        />
        <span
          className={cn(
            "inline-flex border px-3 py-1 text-xs font-semibold",
            statusClasses(booking.status)
          )}
        >
          {formatBookingStatus(booking.status)}
        </span>
      </div>

      {booking.status === "PAID_UNCONFIRMED" && booking.refundNotice ? (
        <div
          role="alert"
          className="mt-6 border border-red-300 bg-red-50 px-5 py-4 text-sm font-medium text-red-900"
        >
          {booking.refundNotice.message}
        </div>
      ) : null}

      <div className="mt-6 border border-navy/15 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-navy/10 bg-cloud/60 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center bg-navy text-white">
              <TrainFront className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-heading text-lg font-semibold text-navy">
                {train ? `${train.name} (${train.number})` : "Train details"}
              </p>
              <p className="text-xs text-navy/65">
                {train
                  ? `${train.origin} → ${train.destination}`
                  : `Train ID: ${booking.trainId}`}
              </p>
            </div>
          </div>

          {booking.status === "PENDING_PAYMENT" ? (
            <Link
              href={`/payment/${booking.id}`}
              className="inline-flex h-10 items-center gap-2 rounded-[2px] bg-blue px-4 text-sm font-semibold text-white hover:bg-blue/90"
            >
              <CreditCard className="size-4" aria-hidden="true" />
              Pay now
            </Link>
          ) : null}
        </div>

        <dl className="grid gap-px bg-navy/10 sm:grid-cols-3">
          <div className="bg-white px-6 py-4">
            <dt className="text-xs text-navy/60">Booking reference</dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-navy">
              {booking.bookingReference ?? "Not issued"}
            </dd>
          </div>
          <div className="bg-white px-6 py-4">
            <dt className="text-xs text-navy/60">Schedule</dt>
            <dd className="mt-1 font-heading text-base font-semibold text-navy">
              {train ? `${train.departureTime}–${train.arrivalTime}` : "—"}
            </dd>
            <p className="mt-0.5 text-xs text-navy/60">
              {train?.timezone ?? "Asia/Dhaka"}
            </p>
          </div>
          <div className="bg-white px-6 py-4">
            <dt className="text-xs text-navy/60">Total paid</dt>
            <dd className="mt-1 font-heading text-base font-semibold text-navy">
              {booking.totalPaid
                ? formatFare(
                    booking.totalPaid.amountMinor,
                    booking.totalPaid.currency
                  )
                : "Not paid yet"}
            </dd>
            <p className="mt-0.5 text-xs text-navy/60">
              {booking.quantity} ticket{booking.quantity === 1 ? "" : "s"}
            </p>
          </div>
        </dl>

        <div className="px-6 py-6">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-navy">
            <Users className="size-4 text-navy/60" aria-hidden="true" />
            Passengers
          </h2>
          <ol className="mt-3 divide-y divide-navy/10 border-y border-navy/10">
            {booking.tickets.map((ticket, index) => (
              <li
                key={`${ticket.passengerName}-${index}`}
                className="flex items-center justify-between py-3 text-sm text-navy"
              >
                <span>{ticket.passengerName}</span>
                <span className="font-mono text-xs text-navy/50">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </li>
            ))}
          </ol>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-navy/10 bg-cream/60 px-6 py-4 text-xs text-navy/65">
          <p>
            Booking ID: <span className="font-mono text-navy">{booking.id}</span>
          </p>
          <p>
            {booking.confirmedAt
              ? `Confirmed ${formatTimestamp(booking.confirmedAt)}`
              : `Created ${formatTimestamp(booking.createdAt)}`}
          </p>
        </div>
      </div>

      {/* SCR-012 / BINV-013: Explicit read-only state; no cancel or refund controls. */}
      <div className="mt-6 flex items-start gap-3 border border-navy/15 bg-cream/60 p-4 text-sm text-navy/80">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          Confirmed bookings cannot be edited, cancelled, or refunded in the
          app. No seat numbers, coaches, or classes are assigned in this MVP.
        </p>
      </div>
    </div>
  )
}
