import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Info,
  TrainFront,
} from "lucide-react"

import { Navbar } from "@/components/site/navbar"
import { authPathWithReturn } from "@/lib/auth-redirect"
import { getServerSession } from "@/lib/session"
import { loadTrain, loadTrainAvailability } from "@/lib/train-data"
import {
  formatDepartureDate,
  readTrainSearchParams,
  trainSearchQuery,
} from "@/lib/train-search"
import { formatFare } from "@/lib/trains"

export const metadata: Metadata = {
  title: "Train details",
}

// Availability must never be statically cached.
export const dynamic = "force-dynamic"

const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/

type TrainDetailPageProps = {
  params: Promise<{ trainId: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function PublicTrainDetailPage({
  params,
  searchParams,
}: TrainDetailPageProps) {
  const { trainId } = await params
  if (!OBJECT_ID_PATTERN.test(trainId)) {
    notFound()
  }

  const queryParams = await searchParams
  const criteria = readTrainSearchParams(queryParams)
  const searchQuery = trainSearchQuery(criteria)
  const backHref = `/search?${searchQuery}`

  const bookingParams = new URLSearchParams(searchQuery)
  bookingParams.set("trainId", trainId)
  const bookingHref = `/booking?${bookingParams.toString()}`

  const [user, trainResult, availabilityResult] = await Promise.all([
    getServerSession(),
    loadTrain(trainId),
    loadTrainAvailability(trainId),
  ])

  const { train, error: trainError } = trainResult
  const { availability } = availabilityResult

  if (!trainError && !train) {
    notFound()
  }

  const remainingSeats =
    availability?.remainingSeats ?? train?.remainingSeats ?? 0
  const advisoryNote =
    availability?.note ?? "Availability is advisory until payment succeeds."

  return (
    <>
      <Navbar />
      <main id="main-content" className="min-h-[calc(100vh-4.5rem)] bg-cream">
        <div className="mx-auto max-w-5xl px-5 pt-10 pb-16 md:px-8 md:pt-14">
          <Link
            href={backHref}
            className="inline-flex items-center gap-2 text-sm font-medium text-navy/70 transition-colors hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to search results
          </Link>

          {trainError || !train ? (
            <div
              role="alert"
              className="mt-6 flex items-start gap-2.5 border border-red-200 bg-white px-5 py-4 text-sm text-red-800"
            >
              <AlertCircle
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <p>{trainError ?? "Train details could not be loaded."}</p>
            </div>
          ) : (
            <div className="mt-6 border border-navy/15 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-navy/10 bg-cloud/60 px-6 py-5">
                <div className="flex min-w-0 items-center gap-4">
                  <span className="grid size-12 shrink-0 place-items-center bg-navy text-white">
                    <TrainFront className="size-6" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold tracking-[0.14em] text-navy/60 uppercase">
                      {train.number}
                    </p>
                    <h1 className="truncate font-heading text-2xl font-semibold tracking-[-0.03em] text-navy md:text-3xl">
                      {train.name}
                    </h1>
                    <p className="mt-1 text-sm text-navy/70">
                      {train.origin} → {train.destination}
                      {criteria.departureDate
                        ? ` · ${formatDepartureDate(criteria.departureDate)}`
                        : ""}
                    </p>
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <p className="text-xs text-navy/60">Fare per ticket</p>
                  <p className="font-heading text-2xl font-semibold text-navy">
                    {formatFare(train.fareMinor, train.currency)}
                  </p>
                </div>
              </div>

              <dl className="grid gap-px bg-navy/10 sm:grid-cols-4">
                <div className="bg-white px-6 py-4">
                  <dt className="text-xs text-navy/60">Departure</dt>
                  <dd className="mt-1 font-heading text-xl font-semibold text-navy">
                    {train.departureTime}
                  </dd>
                  <p className="mt-0.5 text-xs text-navy/60">
                    {train.timezone}
                  </p>
                </div>
                <div className="bg-white px-6 py-4">
                  <dt className="text-xs text-navy/60">Arrival</dt>
                  <dd className="mt-1 font-heading text-xl font-semibold text-navy">
                    {train.arrivalTime}
                  </dd>
                  <p className="mt-0.5 text-xs text-navy/60">
                    {train.timezone}
                  </p>
                </div>
                <div className="bg-white px-6 py-4">
                  <dt className="text-xs text-navy/60">Capacity</dt>
                  <dd className="mt-1 font-heading text-xl font-semibold text-navy">
                    {train.capacity} seats
                  </dd>
                  <p className="mt-0.5 text-xs text-navy/60">Fixed</p>
                </div>
                <div className="bg-white px-6 py-4">
                  <dt className="text-xs text-navy/60">Remaining seats</dt>
                  <dd className="mt-1 font-heading text-xl font-semibold text-navy">
                    {remainingSeats}
                  </dd>
                  <p className="mt-0.5 text-xs text-navy/60">Advisory</p>
                </div>
              </dl>

              <div className="border-t border-navy/10 bg-cream/60 px-6 py-4">
                <div className="flex items-start gap-2.5 text-sm text-navy/80">
                  <Info
                    className="mt-0.5 size-4 shrink-0 text-blue"
                    aria-hidden="true"
                  />
                  <p>
                    {advisoryNote} No seat is held prior to payment, and no seat
                    number, coach, or class is assigned in this MVP.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-4 border-t border-navy/10 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-navy/65">
                  {remainingSeats === 0
                    ? "No seats currently remain on this train."
                    : `${remainingSeats} seat${remainingSeats === 1 ? "" : "s"} currently available (advisory).`}
                </p>

                {remainingSeats === 0 ? (
                  <span className="inline-flex h-11 items-center justify-center border border-navy/20 bg-navy/5 px-6 text-sm font-medium text-navy/60">
                    Sold out
                  </span>
                ) : !user ? (
                  <Link
                    href={authPathWithReturn("/sign-in", bookingHref)}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-[2px] bg-blue px-6 text-sm font-semibold text-white transition-colors hover:bg-blue/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
                  >
                    Sign in to book
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                ) : user.role === "PASSENGER" ? (
                  <Link
                    href={bookingHref}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-[2px] bg-blue px-6 text-sm font-semibold text-white transition-colors hover:bg-blue/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
                  >
                    Continue to booking
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <p className="text-xs font-medium text-navy/70">
                    Staff accounts cannot submit passenger bookings.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </>
  )
}
