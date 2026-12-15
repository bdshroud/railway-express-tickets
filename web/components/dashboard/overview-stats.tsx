import Link from "next/link"
import {
  AlertCircle,
  Banknote,
  CalendarDays,
  Percent,
  Ticket,
  TrainFront,
} from "lucide-react"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatBookingStatus, type BookingStatus } from "@/lib/bookings"
import type { DashboardSummary } from "@/lib/dashboard"
import { formatFare } from "@/lib/trains"

const STATUS_ORDER: BookingStatus[] = [
  "CONFIRMED",
  "PENDING_PAYMENT",
  "PAID_UNCONFIRMED",
]

const STATUS_BAR_CLASSES: Record<BookingStatus, string> = {
  CONFIRMED: "bg-lime",
  PENDING_PAYMENT: "bg-blue",
  PAID_UNCONFIRMED: "bg-navy/35",
}

const STATUS_BADGE_CLASSES: Record<BookingStatus, string> = {
  CONFIRMED: "border-lime/70 bg-lime/25 text-navy",
  PENDING_PAYMENT: "border-blue/40 bg-blue/10 text-navy",
  PAID_UNCONFIRMED: "border-navy/20 bg-cream text-navy/80",
}

function formatCount(value: number) {
  return value.toLocaleString("en-US")
}

function formatPercent(value: number) {
  return value.toLocaleString("en-US", { maximumFractionDigits: 1 })
}

function formatTimestamp(value: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date)
}

export function OverviewStats({
  summary,
  error,
}: {
  summary: DashboardSummary | null
  error: string | null
}) {
  if (error || !summary) {
    return (
      <div
        role="alert"
        className="mt-8 flex items-start gap-2.5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
      >
        <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <div>
          <p>{error ?? "Could not load the overview."}</p>
          <a
            href="/dashboard"
            className="mt-2 inline-block font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
          >
            Try again
          </a>
        </div>
      </div>
    )
  }

  const { trains, bookings, recent, topTrains, generatedAt } = summary

  const kpis = [
    {
      label: "Confirmed tickets",
      value: formatCount(trains.confirmedTickets),
      hint: `${formatCount(trains.totalCapacity)} seats across ${formatCount(trains.total)} trains`,
      icon: Ticket,
    },
    {
      label: "Seat utilization",
      value: `${formatPercent(trains.seatUtilizationPercent)}%`,
      hint: "Confirmed tickets against total capacity",
      icon: Percent,
    },
    {
      label: "Confirmed revenue",
      value: formatFare(
        bookings.confirmedRevenue.amountMinor,
        bookings.confirmedRevenue.currency
      ),
      hint: "Confirmed bookings only; paid-unconfirmed is excluded",
      icon: Banknote,
    },
    {
      label: "Total bookings",
      value: formatCount(bookings.total),
      hint: `${formatCount(recent.bookings)} in the last ${recent.days} days`,
      icon: CalendarDays,
    },
  ]

  const recentConfirmedShare =
    recent.bookings > 0
      ? Math.round((recent.confirmedBookings / recent.bookings) * 100)
      : 0

  return (
    <section aria-labelledby="overview-snapshot" className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="overview-snapshot"
            className="font-heading text-xl font-semibold tracking-tight text-navy"
          >
            Network at a glance
          </h2>
          <p className="mt-1 text-sm text-navy/65">
            Live read-only figures from trains and bookings. Nothing on this
            page changes a booking or a seat count.
          </p>
        </div>
        <p className="text-xs text-navy/55">
          Updated {formatTimestamp(generatedAt)} (Asia/Dhaka)
        </p>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon

          return (
            <div key={kpi.label} className="border border-navy/10 bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <p className="text-[0.65rem] font-semibold tracking-[0.14em] text-navy/60 uppercase">
                  {kpi.label}
                </p>
                <span className="grid size-8 shrink-0 place-items-center bg-cream text-navy">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 font-heading text-xl font-semibold tracking-[-0.03em] break-words text-navy tabular-nums lg:text-2xl">
                {kpi.value}
              </p>
              <p className="mt-1.5 text-xs leading-5 text-navy/60">
                {kpi.hint}
              </p>
            </div>
          )
        })}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <section
          aria-labelledby="bookings-by-status"
          className="border border-navy/10 bg-white p-5"
        >
          <h3
            id="bookings-by-status"
            className="text-[0.65rem] font-semibold tracking-[0.14em] text-navy/60 uppercase"
          >
            Bookings by status
          </h3>
          <p className="mt-2 font-heading text-2xl font-semibold tracking-tight text-navy tabular-nums">
            {formatCount(bookings.total)}
            <span className="ml-2 font-sans text-xs font-medium tracking-normal text-navy/55">
              all statuses
            </span>
          </p>

          <ul className="mt-4 space-y-3">
            {STATUS_ORDER.map((status) => {
              const count = bookings.byStatus[status]
              const share =
                bookings.total > 0 ? (count / bookings.total) * 100 : 0

              return (
                <li key={status}>
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={`border px-2 py-0.5 text-[0.65rem] font-semibold tracking-[0.1em] uppercase ${STATUS_BADGE_CLASSES[status]}`}
                    >
                      {formatBookingStatus(status)}
                    </span>
                    <span className="text-sm font-medium text-navy tabular-nums">
                      {formatCount(count)}
                    </span>
                  </div>
                  <div
                    aria-hidden="true"
                    className="mt-2 h-1.5 w-full overflow-hidden bg-navy/5"
                  >
                    <div
                      className={`h-full ${STATUS_BAR_CLASSES[status]}`}
                      style={{ width: `${share}%` }}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        </section>

        <section
          aria-labelledby="recent-activity"
          className="border border-navy/10 bg-white p-5"
        >
          <h3
            id="recent-activity"
            className="text-[0.65rem] font-semibold tracking-[0.14em] text-navy/60 uppercase"
          >
            Last {recent.days} days
          </h3>
          <div className="mt-2 grid grid-cols-2 gap-4">
            <div>
              <p className="font-heading text-2xl font-semibold tracking-tight text-navy tabular-nums">
                {formatCount(recent.bookings)}
              </p>
              <p className="mt-1 text-xs text-navy/60">Bookings created</p>
            </div>
            <div>
              <p className="font-heading text-2xl font-semibold tracking-tight text-navy tabular-nums">
                {formatCount(recent.confirmedBookings)}
              </p>
              <p className="mt-1 text-xs text-navy/60">Confirmed</p>
            </div>
          </div>

          <div className="mt-4 border-t border-navy/10 pt-3">
            <div className="flex items-center justify-between text-xs text-navy/60">
              <span>Confirmed share</span>
              <span className="font-medium text-navy tabular-nums">
                {recentConfirmedShare}%
              </span>
            </div>
            <div
              aria-hidden="true"
              className="mt-2 h-1.5 w-full overflow-hidden bg-navy/5"
            >
              <div
                className="h-full bg-lime"
                style={{ width: `${recentConfirmedShare}%` }}
              />
            </div>
          </div>
        </section>

        <section
          aria-labelledby="fleet-status"
          className="border border-navy/10 bg-white p-5"
        >
          <h3
            id="fleet-status"
            className="text-[0.65rem] font-semibold tracking-[0.14em] text-navy/60 uppercase"
          >
            Fleet
          </h3>
          <dl className="mt-3 space-y-3 text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-navy/60">Trains</dt>
              <dd className="font-heading text-xl font-semibold text-navy tabular-nums">
                {formatCount(trains.total)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 border-t border-navy/10 pt-3">
              <dt className="text-navy/60">Total capacity</dt>
              <dd className="font-heading text-xl font-semibold text-navy tabular-nums">
                {formatCount(trains.totalCapacity)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 border-t border-navy/10 pt-3">
              <dt className="text-navy/60">Sold out</dt>
              <dd className="font-heading text-xl font-semibold text-navy tabular-nums">
                {formatCount(trains.soldOut)}
              </dd>
            </div>
          </dl>

          <p className="mt-4 flex items-start gap-2 border-t border-navy/10 pt-3 text-xs leading-5 text-navy/60">
            <TrainFront
              className="mt-0.5 size-3.5 shrink-0"
              aria-hidden="true"
            />
            Capacity is fixed per train; remaining seats are derived from the
            confirmed counter.
          </p>
        </section>
      </div>

      <section
        aria-labelledby="top-trains"
        className="mt-4 border border-navy/10 bg-white"
      >
        <div className="flex flex-wrap items-end justify-between gap-2 px-5 pt-5">
          <div>
            <h3
              id="top-trains"
              className="text-[0.65rem] font-semibold tracking-[0.14em] text-navy/60 uppercase"
            >
              Top trains by confirmed tickets
            </h3>
            <p className="mt-1 text-sm text-navy/65">
              Up to five trains ranked by confirmed tickets.
            </p>
          </div>
          <Link
            href="/dashboard/trains"
            className="text-xs font-semibold tracking-[0.12em] text-blue uppercase transition-colors hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
          >
            View all trains
          </Link>
        </div>

        {topTrains.length === 0 ? (
          <div className="m-5 border border-dashed border-navy/25 bg-cloud/60 px-5 py-8 text-center">
            <p className="font-medium text-navy">No confirmed tickets yet.</p>
            <p className="mt-1 text-sm text-navy/60">
              Trains appear here once a booking is confirmed.
            </p>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <Table className="min-w-[620px]">
              <TableHeader className="bg-cloud/70">
                <TableRow className="border-navy/10 hover:bg-transparent">
                  <TableHead className="h-11 px-5 text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
                    Train
                  </TableHead>
                  <TableHead className="h-11 px-5 text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
                    Route
                  </TableHead>
                  <TableHead className="h-11 px-5 text-right text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
                    Confirmed bookings
                  </TableHead>
                  <TableHead className="h-11 px-5 text-right text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
                    Tickets
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-navy/10">
                {topTrains.map((train) => (
                  <TableRow
                    key={train.trainId}
                    className="border-navy/10 hover:bg-cream/60"
                  >
                    <TableCell className="px-5 py-3.5">
                      {train.name ? (
                        <Link
                          href={`/dashboard/trains/${train.trainId}/tickets`}
                          className="font-medium text-navy underline-offset-4 transition-colors hover:text-blue hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
                        >
                          {train.name}
                        </Link>
                      ) : (
                        <span className="font-medium text-navy/60">
                          Train unavailable
                        </span>
                      )}
                      {train.number ? (
                        <p className="mt-1 text-xs tracking-[0.1em] text-navy/55 uppercase">
                          {train.number}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell className="px-5 py-3.5 text-navy/80">
                      {train.origin && train.destination
                        ? `${train.origin} → ${train.destination}`
                        : "Route unavailable"}
                    </TableCell>
                    <TableCell className="px-5 py-3.5 text-right text-navy/80 tabular-nums">
                      {formatCount(train.confirmedBookings)}
                    </TableCell>
                    <TableCell className="px-5 py-3.5 text-right font-medium text-navy tabular-nums">
                      {formatCount(train.confirmedTickets)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </section>
  )
}
