import type { Metadata } from "next"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { AlertCircle, ArrowLeft, Ticket, TrainFront, Users } from "lucide-react"

import { Navbar } from "@/components/site/navbar"
import { PayNowButton } from "@/components/site/pay-now-button"
import { authPathWithReturn } from "@/lib/auth-redirect"
import {
  formatBookingStatus,
  normalizeBookingResponse,
  type BookingStatus,
} from "@/lib/bookings"
import { fetchApi, getServerSession } from "@/lib/session"
import { loadTrain } from "@/lib/train-data"
import { formatFare } from "@/lib/trains"

export const metadata: Metadata = {
  title: "Review and pay",
}

const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/

type PaymentPageProps = {
  params: Promise<{ bookingId: string }>
}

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
      return "border-lime/60 bg-lime/10 text-navy"
    case "PAID_UNCONFIRMED":
      return "border-red-300 bg-red-50 text-red-800"
  }
}


function PaymentErrorPage({ message }: { message: string }) {
  return (
    <>
      <Navbar />
      <main id="main-content" className="min-h-[calc(100vh-4.5rem)] bg-cream">
        <div className="mx-auto max-w-2xl px-5 py-14 md:px-8">
          <div className="border border-red-200 bg-white px-6 py-8">
            <span className="grid size-11 place-items-center bg-red-50 text-red-700">
              <AlertCircle className="size-5" aria-hidden="true" />
            </span>
            <h1 className="mt-5 font-heading text-2xl font-semibold tracking-[-0.03em] text-navy">
              Payment page unavailable
            </h1>
            <p className="mt-2 text-sm leading-6 text-navy/65">{message}</p>
            <Link
              href="/"
              className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-blue hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to train search
            </Link>
          </div>
        </div>
      </main>
    </>
  )
}

export default async function PaymentPage({ params }: PaymentPageProps) {
  const { bookingId } = await params
  const user = await getServerSession()

  if (!user) {
    redirect(authPathWithReturn("/sign-in", `/payment/${bookingId}`))
  }

  if (user.role !== "PASSENGER") {
    redirect("/")
  }

  if (!OBJECT_ID_PATTERN.test(bookingId)) {
    notFound()
  }

  let bookingResponse: Response
  try {
    bookingResponse = await fetchApi(`/api/v1/bookings/${bookingId}`)
  } catch {
    return (
      <PaymentErrorPage message="Could not reach the API. Check that it is running, then try again." />
    )
  }

  if (bookingResponse.status === 401) {
    redirect(authPathWithReturn("/sign-in", `/payment/${bookingId}`))
  }

  if (bookingResponse.status === 404) {
    notFound()
  }

  if (!bookingResponse.ok) {
    return (
      <PaymentErrorPage message="Could not load this booking right now. Please try again." />
    )
  }

  const bookingBody = await bookingResponse.json().catch(() => null)
  const booking = normalizeBookingResponse(bookingBody)
  if (!booking) {
    return (
      <PaymentErrorPage message="The booking response was not in the expected format." />
    )
  }

  const { train } = await loadTrain(booking.trainId)

  const totalMinor =
    train && Number.isSafeInteger(train.fareMinor * booking.quantity)
      ? train.fareMinor * booking.quantity
      : null
  const totalLabel =
    totalMinor !== null && train ? formatFare(totalMinor, train.currency) : null
  const perTicketLabel = train
    ? formatFare(train.fareMinor, train.currency)
    : null
  const isPending = booking.status === "PENDING_PAYMENT"

  return (
    <>
      <Navbar />
      <main id="main-content" className="min-h-[calc(100vh-4.5rem)] bg-cream">
        <div className="mx-auto max-w-6xl px-5 pt-10 pb-16 md:px-8 md:pt-14">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-navy/70 transition-colors hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to train search
          </Link>

          <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-heading text-3xl font-semibold tracking-[-0.035em] text-navy md:text-4xl">
                Review and pay
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-navy/65">
                Your booking is saved. Check the passenger and train details
                below before continuing to payment.
              </p>
            </div>
            <span
              className={`inline-flex border px-3 py-1 text-xs font-semibold ${statusClasses(booking.status)}`}
            >
              {formatBookingStatus(booking.status)}
            </span>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.6fr)]">
            <section
              aria-labelledby="booking-summary-heading"
              className="border border-navy/15 bg-white"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/10 bg-cloud/50 px-5 py-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid size-11 shrink-0 place-items-center bg-navy text-white">
                    <TrainFront className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h2
                      id="booking-summary-heading"
                      className="truncate font-heading text-lg font-semibold text-navy"
                    >
                      {train?.name ?? "Train details unavailable"}
                    </h2>
                    <p className="mt-0.5 truncate text-xs text-navy/65">
                      {train
                        ? `${train.number} · ${train.origin} to ${train.destination}`
                        : `Train ID: ${booking.trainId}`}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs text-navy/65">
                  <Ticket className="size-3.5" aria-hidden="true" />
                  {booking.quantity} ticket
                  {booking.quantity === 1 ? "" : "s"}
                </span>
              </div>

              <dl className="grid gap-px bg-navy/10 sm:grid-cols-3">
                <div className="bg-white px-5 py-4">
                  <dt className="text-xs text-navy/60">Train</dt>
                  <dd className="mt-1 font-heading text-base font-semibold text-navy">
                    {train?.number ?? "—"}
                  </dd>
                  <p className="mt-0.5 text-xs text-navy/60">
                    {train ? train.name : "Not available"}
                  </p>
                </div>
                <div className="bg-white px-5 py-4">
                  <dt className="text-xs text-navy/60">Schedule</dt>
                  <dd className="mt-1 font-heading text-base font-semibold text-navy">
                    {train
                      ? `${train.departureTime}–${train.arrivalTime}`
                      : "—"}
                  </dd>
                  <p className="mt-0.5 text-xs text-navy/60">
                    {train?.timezone ?? "Asia/Dhaka"}
                  </p>
                </div>
                <div className="bg-white px-5 py-4">
                  <dt className="text-xs text-navy/60">Fare per ticket</dt>
                  <dd className="mt-1 font-heading text-base font-semibold text-navy">
                    {perTicketLabel ?? "—"}
                  </dd>
                  <p className="mt-0.5 text-xs text-navy/60">
                    {booking.quantity} × ticket
                  </p>
                </div>
              </dl>

              <div className="px-5 py-6">
                <div className="flex items-center gap-2">
                  <Users className="size-4 text-navy/60" aria-hidden="true" />
                  <h3 className="font-heading text-base font-semibold text-navy">
                    Passengers
                  </h3>
                </div>

                <ol className="mt-4 divide-y divide-navy/10 border-y border-navy/10">
                  {booking.tickets.map((ticket, index) => (
                    <li
                      key={`${ticket.passengerName}-${index}`}
                      className="flex items-center justify-between gap-4 py-3"
                    >
                      <span className="text-sm text-navy">
                        {ticket.passengerName}
                      </span>
                      <span className="font-mono text-xs text-navy/50">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-navy/10 bg-cream px-5 py-4 text-xs text-navy/65">
                <p>
                  Booking ID:{" "}
                  <span className="font-mono break-all text-navy">
                    {booking.id}
                  </span>
                </p>
                <p>Created {formatTimestamp(booking.createdAt)}</p>
              </div>
            </section>

            <aside className="h-fit border border-navy/15 bg-navy p-6 text-white lg:sticky lg:top-24">
              <p className="text-xs font-semibold tracking-[0.18em] text-white/55 uppercase">
                Amount due
              </p>
              <p className="mt-3 font-heading text-4xl font-semibold tracking-[-0.04em]">
                {totalLabel ?? "—"}
              </p>
              <p className="mt-2 text-sm leading-6 text-white/65">
                {train && perTicketLabel
                  ? `${perTicketLabel} × ${booking.quantity} passenger${booking.quantity === 1 ? "" : "s"}`
                  : "Fare could not be loaded for this train."}
              </p>

              <dl className="mt-6 space-y-2 border-y border-white/15 py-4 text-xs">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-white/55">Booking status</dt>
                  <dd className="font-medium text-white">
                    {formatBookingStatus(booking.status)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-white/55">Tickets</dt>
                  <dd className="font-medium text-white">{booking.quantity}</dd>
                </div>
              </dl>

              {isPending ? (
                <PayNowButton
                  bookingId={booking.id}
                  disabled={totalLabel === null}
                />
              ) : booking.status === "PAID_UNCONFIRMED" &&
                booking.refundNotice ? (
                <p
                  role="alert"
                  className="mt-6 border border-red-400/50 bg-red-500/10 px-3 py-3 text-xs leading-5 text-white"
                >
                  {booking.refundNotice.message}
                </p>
              ) : (
                <p className="mt-6 border border-white/15 bg-white/5 px-3 py-3 text-xs leading-5 text-white/75">
                  This booking is already confirmed. Payment is no longer
                  required.
                </p>
              )}

              <p className="mt-4 text-xs leading-5 text-white/55">
                No seat is held until payment succeeds. Availability is checked
                again when the payment is confirmed.
              </p>
            </aside>
          </div>
        </div>
      </main>
    </>
  )
}
