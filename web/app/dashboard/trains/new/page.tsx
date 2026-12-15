import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

import { DashboardPageHeader } from "@/components/dashboard/page-header"
import { TrainForm } from "@/components/dashboard/train-form"
import { requireRole } from "@/lib/session"

export const metadata: Metadata = {
  title: "New train",
}

export default async function NewTrainPage() {
  // Staff-only: Operators and Admins may create trains.
  await requireRole(["OPERATOR", "ADMIN"], "/")

  return (
    <div className="mx-auto max-w-6xl">
      <Link
        href="/dashboard/trains"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-navy/65 transition-colors hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to trains
      </Link>

      <div className="mt-5">
        <DashboardPageHeader
          kicker="Operations"
          title="New train"
          description="Add a train to the network with its route, schedule, and fare. Capacity is fixed at 100 and managed by the server."
        />
      </div>

      <div className="mt-8 max-w-3xl">
        <TrainForm />
      </div>
    </div>
  )
}
