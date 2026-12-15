import Link from "next/link"
import { AlertCircle, ArrowRight, SearchX } from "lucide-react"

import { formatFare, type TrainListItem } from "@/lib/trains"

type TrainResultsProps = {
  trains: TrainListItem[]
  error: string | null
  searchQuery: string
}

function trainDetailHref(trainId: string, searchQuery: string) {
  const params = new URLSearchParams(searchQuery)
  return `/trains/${trainId}?${params.toString()}`
}

function bookingHref(trainId: string, searchQuery: string) {
  const params = new URLSearchParams(searchQuery)
  params.set("trainId", trainId)
  return `/booking?${params.toString()}`
}

export function TrainResults({
  trains,
  error,
  searchQuery,
}: TrainResultsProps) {
  return (
    <section aria-labelledby="train-results-heading" className="mt-8 pb-16">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-navy/15 pb-3">
        <h2
          id="train-results-heading"
          className="font-heading text-lg font-semibold text-navy"
        >
          Available trains
        </h2>
        <p aria-live="polite" className="text-sm text-navy/65">
          {error
            ? "Results unavailable"
            : `${trains.length} train${trains.length === 1 ? "" : "s"} available`}
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>Could not load trains right now.</p>
        </div>
      ) : null}

      {!error && trains.length === 0 ? (
        <div className="mt-4 flex flex-col items-center border border-dashed border-navy/25 bg-white px-6 py-12 text-center">
          <span className="grid size-11 place-items-center bg-cream text-navy">
            <SearchX className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-4 font-heading text-lg font-semibold text-navy">
            No trains match this search.
          </p>
          <p className="mt-1 max-w-sm text-sm leading-6 text-navy/65">
            Try a shorter station name, or leave one station empty to see every
            train on that route.
          </p>
        </div>
      ) : null}

      {!error && trains.length > 0 ? (
        <>
          <ul className="mt-4 grid gap-4">
            {trains.map((train) => {
              const seatsLeft = train.remainingSeats
              const soldOut = seatsLeft === 0

              return (
                <li key={train.id} className="border border-navy/15 bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-navy/10 bg-cloud/50 px-5 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid size-10 shrink-0 place-items-center bg-navy px-1 text-center font-heading text-[0.65rem] font-semibold tracking-wide text-white">
                        {train.number}
                      </span>
                      <div className="min-w-0">
                        <Link
                          href={trainDetailHref(train.id, searchQuery)}
                          className="block truncate font-heading text-base font-semibold text-navy underline-offset-4 hover:text-blue hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
                        >
                          {train.name}
                        </Link>
                        <p className="mt-0.5 truncate text-xs text-navy/65">
                          {train.origin} to {train.destination}
                        </p>
                      </div>
                    </div>

                    <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                      <Link
                        href={trainDetailHref(train.id, searchQuery)}
                        className="inline-flex h-10 flex-1 items-center justify-center border border-navy/25 bg-white px-4 text-sm font-medium text-navy transition-colors hover:border-navy/45 hover:bg-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue sm:flex-none"
                      >
                        View details
                      </Link>
                      {soldOut ? (
                        <span className="inline-flex h-10 flex-1 items-center justify-center border border-navy/15 bg-navy/5 px-4 text-sm font-medium text-navy/55 sm:flex-none">
                          Sold out
                        </span>
                      ) : (
                        <Link
                          href={bookingHref(train.id, searchQuery)}
                          className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 border border-navy bg-navy px-5 text-sm font-medium text-white transition-colors hover:bg-navy/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue sm:flex-none"
                        >
                          Book this train
                          <ArrowRight className="size-4" aria-hidden="true" />
                          <span className="sr-only"> {train.name}</span>
                        </Link>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-px bg-navy/10 sm:grid-cols-3">
                    <div className="bg-white px-5 py-4">
                      <p className="text-xs text-navy/60">Schedule</p>
                      <p className="mt-1 font-heading text-xl font-semibold text-navy">
                        {train.departureTime}–{train.arrivalTime}
                      </p>
                      <p className="mt-0.5 text-xs text-navy/60">
                        {train.timezone}
                      </p>
                    </div>
                    <div className="bg-white px-5 py-4">
                      <p className="text-xs text-navy/60">Fare</p>
                      <p className="mt-1 font-heading text-xl font-semibold text-navy">
                        {formatFare(train.fareMinor, train.currency)}
                      </p>
                    </div>
                    <div className="bg-white px-5 py-4">
                      <p className="text-xs text-navy/60">Seats left</p>
                      <p className="mt-1 font-heading text-xl font-semibold text-navy">
                        {seatsLeft}
                      </p>
                      <p className="mt-0.5 text-xs text-navy/60">Advisory</p>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>

          <p className="mt-3 text-xs text-navy/60">
            Seat counts are advisory until a booking is confirmed.
          </p>
        </>
      ) : null}
    </section>
  )
}
