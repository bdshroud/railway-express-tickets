"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { CalendarDays, CreditCard, Eye, Ticket, TrainFront, Users } from "lucide-react"

import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { BookingPagination } from "@/lib/booking-data"
import {
  formatBookingStatus,
  type BookingDetail,
  type BookingStatus,
} from "@/lib/bookings"
import { formatFare, type TrainListItem } from "@/lib/trains"
import { cn } from "@/lib/utils"

export type PassengerBookingRow = {
  booking: BookingDetail
  train: TrainListItem | null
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

export function PassengerBookings({
  bookings,
  pagination = null,
  error,
}: {
  bookings: PassengerBookingRow[]
  pagination?: BookingPagination | null
  error: string | null
}) {
  const router = useRouter()

  if (error) {
    return (
      <div
        role="alert"
        className="mt-8 flex items-start gap-2.5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
      >
        <Ticket className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>{error}</p>
      </div>
    )
  }

  if (bookings.length === 0) {
    return (
      <div className="mt-8 flex flex-col items-center justify-center border border-dashed border-navy/25 bg-white px-6 py-14 text-center">
        <span className="grid size-12 place-items-center bg-cream text-navy">
          <Ticket className="size-5" aria-hidden="true" />
        </span>
        <h2 className="mt-5 font-heading text-xl font-semibold text-navy">
          No bookings found.
        </h2>
        <p className="mt-2 max-w-sm text-sm leading-6 text-navy/65">
          Bookings made with this account will appear here.
        </p>
        <Link
          href="/search"
          className="mt-5 inline-flex h-10 items-center justify-center border border-navy bg-navy px-4 text-sm font-medium text-white hover:bg-navy/90"
        >
          Search trains
        </Link>
      </div>
    )
  }

  const currentPage = pagination?.page ?? 1
  const pageCount = pagination?.totalPages ?? 0
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1)

  function goToPage(page: number) {
    if (page < 1 || (pageCount > 0 && page > pageCount)) {
      return
    }
    router.push(`/dashboard/my-bookings?page=${page}`)
  }

  return (
    <div className="mt-8 overflow-x-auto border border-navy/10 bg-white">
      <Table className="min-w-[960px]">
        <TableHeader className="bg-cloud/70">
          <TableRow className="border-navy/10 hover:bg-transparent">
            <TableHead className="h-11 px-4 text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
              Booking
            </TableHead>
            <TableHead className="h-11 px-4 text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
              Train
            </TableHead>
            <TableHead className="h-11 px-4 text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
              Passengers
            </TableHead>
            <TableHead className="h-11 px-4 text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
              Total paid
            </TableHead>
            <TableHead className="h-11 px-4 text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
              Status
            </TableHead>
            <TableHead className="h-11 px-4 text-right text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
              Actions
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="divide-y divide-navy/10">
          {bookings.map(({ booking, train }) => (
            <TableRow
              key={booking.id}
              className="border-navy/10 hover:bg-cream/60"
            >
              <TableCell className="px-4 py-4">
                <Link
                  href={`/dashboard/my-bookings/${booking.id}`}
                  className="font-medium text-navy underline-offset-4 hover:text-blue hover:underline"
                >
                  {booking.bookingReference ?? "Not issued yet"}
                </Link>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-navy/60">
                  <CalendarDays className="size-3.5" aria-hidden="true" />
                  {formatTimestamp(booking.createdAt)}
                </p>
              </TableCell>

              <TableCell className="px-4 py-4">
                {train ? (
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 grid size-8 shrink-0 place-items-center bg-navy text-white">
                      <TrainFront className="size-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-medium text-navy">{train.name}</p>
                      <p className="mt-0.5 text-xs text-navy/65">
                        {train.number} · {train.origin} → {train.destination}
                      </p>
                      <p className="text-xs text-navy/65">
                        {train.departureTime} – {train.arrivalTime} (
                        {train.timezone})
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-navy/65">
                    Train details unavailable.
                  </p>
                )}
              </TableCell>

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
                <p className="mt-1.5 text-xs text-navy/60">
                  {booking.quantity} ticket
                  {booking.quantity === 1 ? "" : "s"}
                </p>
              </TableCell>

              <TableCell className="px-4 py-4 font-medium text-navy">
                {booking.totalPaid ? (
                  formatFare(
                    booking.totalPaid.amountMinor,
                    booking.totalPaid.currency
                  )
                ) : (
                  <span className="font-normal text-navy/60">Not paid yet</span>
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

              <TableCell className="px-4 py-4 text-right">
                <div className="flex items-center justify-end gap-2">
                  {booking.status === "PENDING_PAYMENT" ? (
                    <Link
                      href={`/payment/${booking.id}`}
                      className="inline-flex h-8 items-center gap-1.5 bg-blue px-3 text-xs font-semibold text-white hover:bg-blue/90"
                    >
                      <CreditCard className="size-3.5" aria-hidden="true" />
                      Pay now
                    </Link>
                  ) : null}
                  <Link
                    href={`/dashboard/my-bookings/${booking.id}`}
                    className="inline-flex h-8 items-center gap-1.5 border border-navy/20 bg-white px-3 text-xs font-medium text-navy hover:bg-cream"
                  >
                    <Eye className="size-3.5" aria-hidden="true" />
                    Details
                  </Link>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {pageCount > 1 ? (
        <Pagination className="border-t border-navy/10 py-4">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                href={`/dashboard/my-bookings?page=${Math.max(1, currentPage - 1)}`}
                onClick={(event) => {
                  event.preventDefault()
                  goToPage(currentPage - 1)
                }}
                aria-disabled={currentPage <= 1}
              />
            </PaginationItem>
            {pages.map((page) => (
              <PaginationItem key={page}>
                <PaginationLink
                  href={`/dashboard/my-bookings?page=${page}`}
                  onClick={(event) => {
                    event.preventDefault()
                    goToPage(page)
                  }}
                  isActive={page === currentPage}
                >
                  {page}
                </PaginationLink>
              </PaginationItem>
            ))}
            <PaginationItem>
              <PaginationNext
                href={`/dashboard/my-bookings?page=${Math.min(pageCount, currentPage + 1)}`}
                onClick={(event) => {
                  event.preventDefault()
                  goToPage(currentPage + 1)
                }}
                aria-disabled={currentPage >= pageCount}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      ) : null}
    </div>
  )
}
