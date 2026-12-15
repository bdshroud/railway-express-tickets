import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { AlertCircle, ArrowLeft, Info, Pencil, Ticket } from "lucide-react"

import { DashboardPageHeader } from "@/components/dashboard/page-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { requireRole } from "@/lib/session"
import { loadTrain } from "@/lib/train-data"
import { formatFare } from "@/lib/trains"

export const metadata: Metadata = {
  title: "Train",
}

// Train details mirror the live catalog; keep them uncached.
export const dynamic = "force-dynamic"

const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/

type TrainDetailPageProps = {
  params: Promise<{ id: string }>
}

export default async function TrainDetailPage({
  params,
}: TrainDetailPageProps) {
  // Reading a train is staff-only in the dashboard; the API itself is public.
  await requireRole(["OPERATOR", "ADMIN"], "/")

  const { id } = await params
  if (!OBJECT_ID_PATTERN.test(id)) {
    notFound()
  }

  const { train, error } = await loadTrain(id)

  return (
    <div className="mx-auto max-w-6xl">
      <Link
        href="/dashboard/trains"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-navy/65 transition-colors hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to trains
      </Link>

      {error ? (
        <div
          role="alert"
          className="mt-8 flex items-start gap-2.5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{error}</p>
        </div>
      ) : !train ? (
        notFound()
      ) : (
        <>
          <div className="mt-5">
            <DashboardPageHeader
              kicker="Operations"
              title={train.name}
              description={`${train.number} · ${train.origin} to ${train.destination}. Capacity is fixed at 100; confirmed bookings are not affected by schedule or fare edits.`}
            />
          </div>

          <Card className="mt-8">
            <CardHeader>
              <CardTitle>Train details</CardTitle>
              <CardDescription>
                Schedule, route, and fare from the live catalog.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-px border border-navy/10 bg-navy/10 sm:grid-cols-2">
                <Detail label="Train number">
                  <Badge
                    variant="outline"
                    className="border-navy/20 bg-white px-1.5 text-[0.65rem] tracking-[0.1em] text-navy/70 uppercase"
                  >
                    {train.number}
                  </Badge>
                </Detail>
                <Detail label="Route">
                  {train.origin} → {train.destination}
                </Detail>
                <Detail label="Schedule">
                  {train.departureTime} – {train.arrivalTime}
                </Detail>
                <Detail label="Timezone">{train.timezone}</Detail>
                <Detail label="Fare">
                  {formatFare(train.fareMinor, train.currency)}
                </Detail>
                <Detail label="Capacity">{train.capacity} seats</Detail>
              </dl>
            </CardContent>
          </Card>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button
              variant="outline"
              className="h-10 gap-2 border-navy/25 px-4"
              nativeButton={false}
              render={<Link href={`/dashboard/trains/${train.id}/edit`} />}
            >
              <Pencil aria-hidden="true" />
              Update train
            </Button>
            <Button
              variant="outline"
              className="h-10 gap-2 border-navy/25 px-4"
              nativeButton={false}
              render={<Link href={`/dashboard/trains/${train.id}/tickets`} />}
            >
              <Ticket aria-hidden="true" />
              View tickets
            </Button>
          </div>

          <div className="mt-6 flex items-start gap-3 border border-navy/15 bg-cream/60 p-4 text-sm text-navy/80">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>
              Seats remaining are derived from confirmed bookings and are not
              edited here. Only schedule fields and fare can change.
            </p>
          </div>
        </>
      )}
    </div>
  )
}

function Detail({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="bg-white px-5 py-4">
      <dt className="text-xs font-semibold tracking-[0.12em] text-navy/60 uppercase">
        {label}
      </dt>
      <dd className="mt-1 font-medium text-navy">{children}</dd>
    </div>
  )
}
