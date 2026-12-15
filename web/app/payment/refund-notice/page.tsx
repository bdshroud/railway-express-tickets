import type { Metadata } from "next"
import Link from "next/link"
import { AlertCircle } from "lucide-react"

import { Navbar } from "@/components/site/navbar"
import { loadSingleBooking } from "@/lib/booking-data"
import { APPROVED_REFUND_NOTICE_MESSAGE } from "@/lib/bookings"
import { getServerSession } from "@/lib/session"
import { formatFare } from "@/lib/trains"

export const metadata: Metadata = {
  title: "Booking not confirmed",
}

export const dynamic = "force-dynamic"

const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/

type RefundNoticePageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function PaymentRefundNoticePage({
  searchParams,
}: RefundNoticePageProps) {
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

  const message =
    booking?.refundNotice?.message ?? APPROVED_REFUND_NOTICE_MESSAGE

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
              Booking could not be confirmed
            </h1>

            <p
              role="alert"
              className="mt-4 border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium leading-6 text-red-900"
            >
              {message}
            </p>

            {booking?.totalPaid ? (
              <dl className="mt-5 grid gap-2 border border-navy/10 bg-cloud/50 px-4 py-3 text-xs text-navy/75">
                <div className="flex items-center justify-between gap-4">
                  <dt>Amount paid</dt>
                  <dd className="font-semibold text-navy">
                    {formatFare(
                      booking.totalPaid.amountMinor,
                      booking.totalPaid.currency
                    )}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt>Status</dt>
                  <dd className="font-medium text-navy">Paid, unconfirmed</dd>
                </div>
              </dl>
            ) : null}

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/dashboard/my-bookings"
                className="inline-flex h-10 items-center justify-center rounded-[2px] bg-blue px-5 text-sm font-semibold text-white hover:bg-blue/90"
              >
                View my bookings
              </Link>
              <Link
                href="/"
                className="inline-flex h-10 items-center justify-center border border-navy/25 bg-white px-5 text-sm font-medium text-navy hover:bg-cream"
              >
                Search trains
              </Link>
            </div>
          </div>
        </div>
      </main>
    </>
  )
}
