import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowRight, CheckCircle2, Info, TrainFront, Users } from "lucide-react"

import { Navbar } from "@/components/site/navbar"
import { loadSingleBooking } from "@/lib/booking-data"
import { formatBookingStatus } from "@/lib/bookings"
import { getServerSession } from "@/lib/session"
import { loadTrain } from "@/lib/train-data"
import { formatFare } from "@/lib/trains"

export const metadata: Metadata = {
  title: "Booking confirmed",
}

export const dynamic = "force-dynamic"

const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/

type PaymentSuccessPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function PaymentSuccessPage({
  searchParams,
}: PaymentSuccessPageProps) {
  const params = await searchParams
  const rawBookingId = Array.isArray(params.bookingId)
    ? params.bookingId[0]
    : params.bookingId
  const bookingId =
    typeof rawBookingId === "string" && OBJECT_ID_PATTERN.test(rawBookingId)
      ? rawBookingId
      : null

  const user = await getServerSession()
  const bookingResult =
    user && bookingId ? await loadSingleBooking(bookingId) : null

  const booking =
    bookingResult?.status === "found" ? bookingResult.booking : null

  if (booking?.status === "PAID_UNCONFIRMED") {
    redirect(`/payment/refund-notice?bookingId=${booking.id}`)
  }

  const train =
    booking && booking.status === "CONFIRMED"
      ? (await loadTrain(booking.trainId)).train
      : null

  return (
    <>
      <Navbar />
      <main id="main-content" className="min-h-[calc(100vh-4.5rem)] bg-cream">
        <div className="mx-auto max-w-3xl px-5 py-14 md:px-8">
          <div className="border border-navy/15 bg-white px-6 py-8 md:px-8">
            <span className="grid size-11 place-items-center bg-lime/20 text-navy">
              <CheckCircle2 className="size-5" aria-hidden="true" />
            </span>

            {booking && booking.status === "CONFIRMED" ? (
              <>
                <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold tracking-[0.16em] text-navy/60 uppercase">
                      {formatBookingStatus(booking.status)}
                    </p>
                    <h1 className="mt-1 font-heading text-2xl font-semibold tracking-[-0.03em] text-navy md:text-3xl">
                      Booking confirmed
                    </h1>
                    <p className="mt-2 text-sm leading-6 text-navy/65">
                      Your payment succeeded and your seats are confirmed. A
                      confirmation email has been requested for your registered
                      email address.
                    </p>
                  </div>
                  {booking.bookingReference ? (
                    <div className="border border-lime/60 bg-lime/15 px-3.5 py-2 text-right">
                      <p className="text-[0.65rem] font-semibold tracking-[0.14em] text-navy/65 uppercase">
                        Booking reference
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-semibold text-navy">
                        {booking.bookingReference}
                      </p>
                    </div>
                  ) : null}
                </div>

                <dl className="mt-6 grid gap-px border border-navy/10 bg-navy/10 sm:grid-cols-3">
                  <div className="bg-white px-4 py-3.5">
                    <dt className="text-xs text-navy/60">Train</dt>
                    <dd className="mt-1 flex items-center gap-1.5 font-heading text-base font-semibold text-navy">
                      <TrainFront
                        className="size-4 shrink-0 text-navy/70"
                        aria-hidden="true"
                      />
                      {train ? `${train.name} (${train.number})` : "Confirmed"}
                    </dd>
                    {train ? (
                      <p className="mt-0.5 text-xs text-navy/60">
                        {train.origin} → {train.destination}
                      </p>
                    ) : null}
                  </div>
                  <div className="bg-white px-4 py-3.5">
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
                  <div className="bg-white px-4 py-3.5">
                    <dt className="text-xs text-navy/60">Total paid</dt>
                    <dd className="mt-1 font-heading text-base font-semibold text-navy">
                      {booking.totalPaid
                        ? formatFare(
                            booking.totalPaid.amountMinor,
                            booking.totalPaid.currency
                          )
                        : "—"}
                    </dd>
                    <p className="mt-0.5 text-xs text-navy/60">
                      {booking.quantity} ticket
                      {booking.quantity === 1 ? "" : "s"}
                    </p>
                  </div>
                </dl>

                <div className="mt-6">
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-navy">
                    <Users className="size-4 text-navy/60" aria-hidden="true" />
                    Passengers
                  </h2>
                  <ol className="mt-3 divide-y divide-navy/10 border-y border-navy/10">
                    {booking.tickets.map((ticket, index) => (
                      <li
                        key={`${ticket.passengerName}-${index}`}
                        className="flex items-center justify-between py-2.5 text-sm text-navy"
                      >
                        <span>{ticket.passengerName}</span>
                        <span className="font-mono text-xs text-navy/50">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="mt-6 flex items-start gap-2.5 border border-navy/15 bg-cream/60 px-4 py-3 text-xs leading-5 text-navy/75">
                  <Info
                    className="mt-0.5 size-4 shrink-0 text-navy/60"
                    aria-hidden="true"
                  />
                  <p>
                    Confirmed bookings cannot be edited, cancelled, or refunded
                    in the app.
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href={`/dashboard/my-bookings/${booking.id}`}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-[2px] bg-blue px-5 text-sm font-semibold text-white hover:bg-blue/90"
                  >
                    View ticket details
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/dashboard/my-bookings"
                    className="inline-flex h-10 items-center justify-center border border-navy/25 bg-white px-5 text-sm font-medium text-navy hover:bg-cream"
                  >
                    View my bookings
                  </Link>
                </div>
              </>
            ) : (
              <>
                <h1 className="mt-5 font-heading text-2xl font-semibold tracking-[-0.03em] text-navy">
                  Payment successful
                </h1>
                <p className="mt-2 text-sm leading-6 text-navy/65">
                  Thank you. Your payment was completed. Open your booking
                  history to review your booking confirmation and ticket
                  reference.
                </p>
                <Link
                  href="/dashboard/my-bookings"
                  className="mt-6 inline-flex h-10 items-center justify-center gap-2 rounded-[2px] bg-blue px-5 text-sm font-semibold text-white hover:bg-blue/90"
                >
                  View my bookings
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </>
            )}
          </div>
        </div>
      </main>
    </>
  )
}
