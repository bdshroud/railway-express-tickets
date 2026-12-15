"use client"

import { useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  Eye,
  Info,
  Pencil,
  Plus,
  RefreshCw,
  Ticket,
  TrainFront,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatFare, type TrainListItem } from "@/lib/trains"
import { cn } from "@/lib/utils"

export function TrainList({
  trains,
  error,
}: {
  trains: TrainListItem[]
  error: string | null
}) {
  const router = useRouter()
  const [refreshing, startTransition] = useTransition()

  function refresh() {
    startTransition(() => {
      router.refresh()
    })
  }

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-navy/65">
          {trains.length} train{trains.length === 1 ? "" : "s"} in the system
        </p>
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

      {trains.length === 0 ? (
        error ? null : (
          <div className="mt-4 flex flex-col items-center justify-center border border-dashed border-navy/25 bg-white px-6 py-14 text-center">
            <span className="grid size-12 place-items-center bg-cream text-navy">
              <TrainFront className="size-5" aria-hidden="true" />
            </span>
            <h2 className="mt-5 font-heading text-xl font-semibold text-navy">
              No trains yet.
            </h2>
            <p className="mt-2 max-w-sm text-sm leading-6 text-navy/65">
              Create the first train and it will appear here with its route,
              schedule, and fare.
            </p>
            <Link
              href="/dashboard/trains/new"
              className="mt-5 inline-flex h-10 items-center gap-2 border border-navy bg-navy px-4 text-sm font-medium text-white transition-colors hover:bg-navy/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
            >
              <Plus className="size-4" aria-hidden="true" />
              New train
            </Link>
          </div>
        )
      ) : (
        <div className="mt-4 overflow-x-auto border border-navy/10 bg-white">
          <Table className="min-w-[880px]">
            <TableHeader className="bg-cloud/70">
              <TableRow className="border-navy/10 hover:bg-transparent">
                <TableHead className="h-11 px-4 text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
                  Train
                </TableHead>
                <TableHead className="h-11 px-4 text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
                  Route
                </TableHead>
                <TableHead className="h-11 px-4 text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
                  Schedule
                </TableHead>
                <TableHead className="h-11 px-4 text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
                  Fare
                </TableHead>
                <TableHead className="h-11 px-4 text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
                  Seats left
                </TableHead>
                <TableHead className="h-11 px-4 text-right text-xs font-semibold tracking-[0.12em] text-navy/70 uppercase">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-navy/10">
              {trains.map((train) => {
                const seatsLeft = Math.max(
                  0,
                  train.capacity - train.confirmedCount
                )

                return (
                  <TableRow
                    key={train.id}
                    className="border-navy/10 hover:bg-cream/60"
                  >
                    <TableCell className="px-4 py-3.5">
                      <p className="font-medium text-navy">{train.name}</p>
                      <Badge
                        variant="outline"
                        className="mt-1 border-navy/20 bg-white px-1.5 text-[0.65rem] tracking-[0.1em] text-navy/70 uppercase"
                      >
                        {train.number}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-navy/80">
                      {train.origin} → {train.destination}
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      <p className="font-medium text-navy">
                        {train.departureTime} – {train.arrivalTime}
                      </p>
                      <p className="text-xs text-navy/65">{train.timezone}</p>
                    </TableCell>
                    <TableCell className="px-4 py-3.5 font-medium text-navy">
                      {formatFare(train.fareMinor, train.currency)}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-navy/80">
                      {seatsLeft} of {train.capacity}
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          nativeButton={false}
                          render={
                            <Link
                              href={`/dashboard/trains/${train.id}/tickets`}
                            />
                          }
                          aria-label={`View tickets for ${train.name}`}
                        >
                          <Ticket aria-hidden="true" />
                          Tickets
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          nativeButton={false}
                          render={
                            <Link href={`/dashboard/trains/${train.id}`} />
                          }
                          aria-label={`View ${train.name}`}
                        >
                          <Eye aria-hidden="true" />
                          View
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          nativeButton={false}
                          render={
                            <Link href={`/dashboard/trains/${train.id}/edit`} />
                          }
                          aria-label={`Update ${train.name}`}
                        >
                          <Pencil aria-hidden="true" />
                          Update
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <div className="mt-6 flex items-start gap-3 border border-navy/15 bg-cream/60 p-4 text-sm text-navy/80">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <div>
          <p className="font-semibold">Capacity is never edited here.</p>
          <p className="mt-1 text-navy/70">
            View, tickets, and schedule/fare updates are live. Deleting a train
            is not part of the approved MVP contract.
          </p>
        </div>
      </div>
    </div>
  )
}
