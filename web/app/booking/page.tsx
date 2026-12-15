import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft } from "lucide-react"

import { BookingForm } from "@/components/site/booking-form"
import { Navbar } from "@/components/site/navbar"
import { authPathWithReturn } from "@/lib/auth-redirect"
import { getServerSession } from "@/lib/session"
import { loadTrain, loadTrainAvailability } from "@/lib/train-data"
import { readTrainSearchParams, trainSearchQuery } from "@/lib/train-search"

export const metadata: Metadata = {
  title: "Booking",
}

// Live advisory remaining seats must always be fetched per request.
export const dynamic = "force-dynamic"

const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/

type BookingPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

function bookingHrefFromParams(
  params: Record<string, string | string[] | undefined>
) {
  const query = new URLSearchParams()

  for (const [key, value] of Object.entries(params)) {
    const first = Array.isArray(value) ? value[0] : value
    if (first !== undefined) {
      query.set(key, first)
    }
  }

  const search = query.toString()
  return search ? `/booking?${search}` : "/booking"
}

export default async function BookingPage({ searchParams }: BookingPageProps) {
  const params = await searchParams
  const user = await getServerSession()

  if (!user) {
    redirect(authPathWithReturn("/sign-in", bookingHrefFromParams(params)))
  }

  if (user.role !== "PASSENGER") {
    redirect("/")
  }

  const criteria = readTrainSearchParams(params)
  const searchHref = `/search?${trainSearchQuery(criteria)}`
  const first = (value: string | string[] | undefined) =>
    Array.isArray(value) ? value[0] : value
  const trainId = first(params.trainId)?.trim() ?? ""

  const hasValidId = OBJECT_ID_PATTERN.test(trainId)
  const [trainResult, availabilityResult] = hasValidId
    ? await Promise.all([loadTrain(trainId), loadTrainAvailability(trainId)])
    : [
        { train: null, error: null },
        { availability: null, error: null },
      ]

  const train = trainResult.train
  const availability = availabilityResult.availability
  const liveRemaining =
    availability?.remainingSeats ?? train?.remainingSeats ?? undefined

  return (
    <>
      <Navbar />
      <main id="main-content" className="min-h-[calc(100vh-4.5rem)] bg-cream">
        <div className="mx-auto max-w-6xl px-5 pt-10 pb-16 md:px-8 md:pt-14">
          <Link
            href={searchHref}
            className="inline-flex items-center gap-2 text-sm font-medium text-navy/70 transition-colors hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to search results
          </Link>

          <h1 className="mt-6 font-heading text-3xl font-semibold tracking-[-0.035em] text-navy md:text-4xl">
            Booking
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-navy/65">
            Add the ticket quantity and one name per passenger. Your booking is
            saved as pending payment.
          </p>

          {trainId && train ? (
            <BookingForm
              key={`${train.id}-${liveRemaining ?? "none"}-${criteria.passengers}`}
              trainId={train.id}
              trainName={train.name}
              trainNumber={train.number}
              departureTime={train.departureTime}
              arrivalTime={train.arrivalTime}
              timezone={train.timezone}
              fareMinor={train.fareMinor}
              currency={train.currency}
              initialQuantity={criteria.passengers}
              maxQuantity={liveRemaining}
              origin={train.origin}
              destination={train.destination}
              departureDate={criteria.departureDate}
              accountName={user.name}
            />
          ) : (
            <div
              role="alert"
              className="mt-8 border border-navy/15 bg-white px-5 py-6 text-sm text-navy/70"
            >
              {trainResult.error
                ? trainResult.error
                : "Choose a valid train from search results to open its booking form."}
            </div>
          )}
        </div>
      </main>
    </>
  )
}
