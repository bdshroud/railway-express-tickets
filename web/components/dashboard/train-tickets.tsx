import { CalendarDays, Ticket, Users } from "lucide-react"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  formatBookingStatus,
  type BookingDetail,
  type BookingStatus,
} from "@/lib/bookings"
import { formatFare, type TrainListItem } from "@/lib/trains"
import { cn } from "@/lib/utils"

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

export function TrainTickets({
  train,
  bookings,
  totalItems,
  error,
}: {
  train: TrainListItem
  bookings: BookingDetail[]
  totalItems: number
  error: string | null
}) {
  const ticketsInView = bookings.reduce(
    (total, booking) => total + booking.quantity,
    0
  )
  const seatsLeft = Math.max(0, train.capacity - train.confirmedCount)

  return (
    <div className="mt-8">
      <dl className="grid gap-px border border-navy/10 bg-navy/10 sm:grid-cols-3">
        <div className="bg-white px-5 py-4">
          <dt className="text-xs font-semibold tracking-[0.12em] text-navy/60 uppercase">
            Seats confirmed
          </dt>
          <dd className="mt-1 font-heading text-2xl font-semibold text-navy">
            {train.confirmedCount}
            <span className="ml-1 font-sans text-sm font-normal text-navy/60">
              of {train.capacity}
            </span>
          </dd>
          <p className="mt-1 text-xs text-navy/60">{seatsLeft} seats left</p>
        </div>
        <div className="bg-white px-5 py-4">
          <dt className="text-xs font-semibold tracking-[0.12em] text-navy/60 uppercase">
            Bookings
          </dt>
          <dd className="mt-1 font-heading text-2xl font-semibold text-navy">
            {totalItems}
          </dd>
          <p className="mt-1 text-xs text-navy/60">
            Including pending and unpaid bookings
          </p>
        </div>
        <div className="bg-white px-5 py-4">
          <dt className="text-xs font-semibold tracking-[0.12em] text-navy/60 uppercase">
            Tickets in view
          </dt>
          <dd className="mt-1 font-heading text-2xl font-semibold text-navy">
            {ticketsInView}
          </dd>
          <p className="mt-1 text-xs text-navy/60">
            Across the {bookings.length} booking
            {bookings.length === 1 ? "" : "s"} loaded
          </p>
        </div>
      </dl>

      {error ? (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2.5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <Ticket className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{error}</p>
        </div>
      ) : null}

      {!error && bookings.length === 0 ? (
        <div className="mt-6 flex flex-col items-center justify-center border border-dashed border-navy/25 bg-white px-6 py-14 text-center">
          <span className="grid size-12 place-items-center bg-cream text-navy">
            <Ticket className="size-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-heading text-xl font-semibold text-navy">
            No tickets yet.
          </h2>
          <p className="mt-2 max-w-sm text-sm leading-6 text-navy/65">
            Bookings for this train will appear here as soon as passengers
            submit them.
          </p>
        </div>
      ) : null}

      {bookings.length > 0 ? (
        <div className="mt-6 overflow-x-auto border border-navy/10 bg-white">
          <Table className="min-w-[900px]">
            <TableHeader className="bg-cloud/70">
              <TableRow className="border-navy/10 hover:bg-transparent">
                <TableHead className="h-11 px-4 text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
                  Passenger
                </TableHead>
                <TableHead className="h-11 px-4 text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
                  Booking
                </TableHead>
                <TableHead className="h-11 px-4 text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
                  Tickets
                </TableHead>
                <TableHead className="h-11 px-4 text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
                  Paid
                </TableHead>
                <TableHead className="h-11 px-4 text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
                  Status
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-navy/10">
              {bookings.map((booking) => (
                <TableRow
                  key={booking.id}
                  className="border-navy/10 align-top hover:bg-cream/60"
                >
                  <TableCell className="px-4 py-4">
                    <ul className="space-y-1 text-sm text-navy/80">
                      {booking.tickets.map((ticket, index) => (
                        <li
                          key={`${booking.id}-${index}`}
                          className="flex items-center gap-1.5"
                        >
                          <Users
                            className="size-3.5 text-navy/45"
                            aria-hidden="true"
                          />
                          {ticket.passengerName}
                        </li>
                      ))}
                    </ul>
                  </TableCell>

                  <TableCell className="px-4 py-4">
                    <p className="font-medium text-navy">
                      {booking.bookingReference ?? "Reference not issued"}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-navy/60">
                      <CalendarDays className="size-3.5" aria-hidden="true" />
                      {formatTimestamp(booking.createdAt)}
                    </p>
                    <p className="mt-1 font-mono text-xs break-all text-navy/45">
                      {booking.id}
                    </p>
                  </TableCell>

                  <TableCell className="px-4 py-4 text-navy/80">
                    {booking.quantity}
                  </TableCell>

                  <TableCell className="px-4 py-4 font-medium text-navy">
                    {booking.totalPaid ? (
                      formatFare(
                        booking.totalPaid.amountMinor,
                        booking.totalPaid.currency
                      )
                    ) : (
                      <span className="font-normal text-navy/60">
                        Not paid yet
                      </span>
                    )}
                  </TableCell>

                  <TableCell className="px-4 py-4">
                    <span
                      className={cn(
                        "inline-flex border px-2.5 py-1 text-xs font-semibold",
                        statusClasses(booking.status)
                      )}
                    >
                      {formatBookingStatus(booking.status)}
                    </span>
                    {booking.status === "PAID_UNCONFIRMED" &&
                    booking.refundNotice ? (
                      <p className="mt-2 max-w-xs text-xs leading-5 text-red-700">
                        {booking.refundNotice.message}
                      </p>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : null}
    </div>
  )
}
