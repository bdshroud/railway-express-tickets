"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { AlertCircle, RefreshCw, Ticket } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
  BOOKING_STATUSES,
  formatBookingStatus,
  type BookingDetail,
  type BookingStatus,
} from "@/lib/bookings"
import { formatFare, type TrainListItem } from "@/lib/trains"
import { cn } from "@/lib/utils"

const STATUS_BADGE_CLASSES: Record<BookingStatus, string> = {
  CONFIRMED: "border-lime/70 bg-lime/25 text-navy",
  PENDING_PAYMENT: "border-blue/40 bg-blue/10 text-navy",
  PAID_UNCONFIRMED: "border-red-300 bg-red-50 text-red-800",
}

function formatDateTime(value: string) {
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

function buildBookingsUrl(page: number, status: string, trainId: string) {
  const params = new URLSearchParams()
  if (page > 1) {
    params.set("page", String(page))
  }
  if (status) {
    params.set("status", status)
  }
  if (trainId) {
    params.set("trainId", trainId)
  }
  const query = params.toString()
  return query ? `/dashboard/bookings?${query}` : "/dashboard/bookings"
}

export function BookingList({
  bookings,
  trains = [],
  pagination,
  initialStatus = "",
  initialTrainId = "",
  error,
}: {
  bookings: BookingDetail[]
  trains?: TrainListItem[]
  pagination: BookingPagination | null
  initialStatus?: string
  initialTrainId?: string
  error: string | null
}) {
  const router = useRouter()
  const [refreshing, startTransition] = useTransition()

  const trainsById = new Map(trains.map((train) => [train.id, train]))

  function refresh() {
    startTransition(() => {
      router.refresh()
    })
  }

  const currentPage = pagination?.page ?? 1
  const pageCount = pagination?.totalPages ?? 0
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1)

  function goToPage(page: number) {
    if (page < 1 || (pageCount > 0 && page > pageCount)) {
      return
    }
    router.push(buildBookingsUrl(page, initialStatus, initialTrainId))
  }

  function applyFilter(nextStatus: string, nextTrainId: string) {
    router.push(buildBookingsUrl(1, nextStatus, nextTrainId))
  }

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-navy/65">
            {pagination
              ? `${pagination.totalItems} booking${pagination.totalItems === 1 ? "" : "s"}`
              : `${bookings.length} booking${bookings.length === 1 ? "" : "s"} loaded`}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="filter-status" className="sr-only">
              Filter by status
            </label>
            <select
              id="filter-status"
              value={initialStatus}
              onChange={(event) =>
                applyFilter(event.target.value, initialTrainId)
              }
              className="h-9 border border-navy/20 bg-white px-2.5 text-xs font-medium text-navy focus:border-blue focus:outline-none"
            >
              <option value="">All statuses</option>
              {BOOKING_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {formatBookingStatus(status)}
                </option>
              ))}
            </select>

            {trains.length > 0 ? (
              <>
                <label htmlFor="filter-train" className="sr-only">
                  Filter by train
                </label>
                <select
                  id="filter-train"
                  value={initialTrainId}
                  onChange={(event) =>
                    applyFilter(initialStatus, event.target.value)
                  }
                  className="h-9 border border-navy/20 bg-white px-2.5 text-xs font-medium text-navy focus:border-blue focus:outline-none"
                >
                  <option value="">All trains</option>
                  {trains.map((train) => (
                    <option key={train.id} value={train.id}>
                      {train.name} ({train.number})
                    </option>
                  ))}
                </select>
              </>
            ) : null}
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={refresh}
          disabled={refreshing}
          aria-busy={refreshing}
          className="h-9 gap-2 border-navy/20 px-3"
        >
          <RefreshCw
            className={cn("size-4", refreshing && "animate-spin")}
            aria-hidden="true"
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </Button>
      </div>

      {error ? (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <div>
            <p>{error}</p>
            <button
              type="button"
              onClick={refresh}
              className="mt-2 font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
            >
              Try again
            </button>
          </div>
        </div>
      ) : null}

      {bookings.length === 0 ? (
        error ? null : (
          <div className="mt-4 flex flex-col items-center justify-center border border-dashed border-navy/25 bg-white px-6 py-14 text-center">
            <span className="grid size-12 place-items-center bg-cream text-navy">
              <Ticket className="size-5" aria-hidden="true" />
            </span>
            <h2 className="mt-5 font-heading text-xl font-semibold text-navy">
              No bookings found.
            </h2>
            <p className="mt-2 max-w-sm text-sm leading-6 text-navy/65">
              Bookings matching the current view will appear here once created.
            </p>
          </div>
        )
      ) : (
        <div className="mt-4 overflow-x-auto border border-navy/10 bg-white">
          <Table className="min-w-[980px]">
            <TableHeader className="bg-cloud/70">
              <TableRow className="border-navy/10 hover:bg-transparent">
                <TableHead className="h-11 px-4 text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
                  Reference
                </TableHead>
                <TableHead className="h-11 px-4 text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
                  Status
                </TableHead>
                <TableHead className="h-11 px-4 text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
                  Train
                </TableHead>
                <TableHead className="h-11 px-4 text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
                  Passengers
                </TableHead>
                <TableHead className="h-11 px-4 text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
                  Tickets
                </TableHead>
                <TableHead className="h-11 px-4 text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
                  Total paid
                </TableHead>
                <TableHead className="h-11 px-4 text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
                  Created
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-navy/10">
              {bookings.map((booking) => {
                const train = trainsById.get(booking.trainId)

                return (
                  <TableRow
                    key={booking.id}
                    className="border-navy/10 align-top hover:bg-cream/60"
                  >
                    <TableCell className="px-4 py-3.5">
                      {booking.bookingReference ? (
                        <span className="font-medium text-navy">
                          {booking.bookingReference}
                        </span>
                      ) : (
                        <span className="text-navy/50">—</span>
                      )}
                      <p className="mt-0.5 font-mono text-[0.7rem] text-navy/45">
                        {booking.id}
                      </p>
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      <Badge
                        variant="outline"
                        className={cn(
                          "px-1.5 text-[0.65rem] tracking-[0.08em] uppercase",
                          STATUS_BADGE_CLASSES[booking.status]
                        )}
                      >
                        {formatBookingStatus(booking.status)}
                      </Badge>
                      {booking.status === "PAID_UNCONFIRMED" &&
                      booking.refundNotice ? (
                        <p className="mt-1.5 max-w-[14rem] text-[0.7rem] leading-4 text-red-700">
                          {booking.refundNotice.message}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      {train ? (
                        <div>
                          <p className="font-medium text-navy">{train.name}</p>
                          <p className="mt-0.5 text-xs text-navy/65">
                            {train.number} · {train.origin} →{" "}
                            {train.destination}
                          </p>
                        </div>
                      ) : (
                        <span className="font-mono text-xs text-navy/75">
                          {booking.trainId}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      <ul className="space-y-0.5 text-sm text-navy">
                        {booking.tickets.map((ticket, index) => (
                          <li key={`${booking.id}-p-${index}`}>
                            {ticket.passengerName}
                          </li>
                        ))}
                      </ul>
                      <p className="mt-1 font-mono text-[0.7rem] text-navy/45">
                        {booking.userId}
                      </p>
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-navy/80">
                      {booking.quantity}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 font-medium text-navy">
                      {booking.totalPaid
                        ? formatFare(
                            booking.totalPaid.amountMinor,
                            booking.totalPaid.currency
                          )
                        : "—"}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-navy/75">
                      {formatDateTime(booking.createdAt)}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
          {pageCount > 1 ? (
            <Pagination className="border-t border-navy/10 py-4">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href={buildBookingsUrl(
                      Math.max(1, currentPage - 1),
                      initialStatus,
                      initialTrainId
                    )}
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
                      href={buildBookingsUrl(
                        page,
                        initialStatus,
                        initialTrainId
                      )}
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
                    href={buildBookingsUrl(
                      Math.min(pageCount, currentPage + 1),
                      initialStatus,
                      initialTrainId
                    )}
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
      )}
    </div>
  )
}
