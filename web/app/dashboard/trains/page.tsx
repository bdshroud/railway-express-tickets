import type { Metadata } from "next"
import Link from "next/link"
import { Plus } from "lucide-react"

import { DashboardPageHeader } from "@/components/dashboard/page-header"
import { TrainList } from "@/components/dashboard/train-list"
import { loadTrains } from "@/lib/train-data"
import { requireRole } from "@/lib/session"

export const metadata: Metadata = {
  title: "Trains",
}

// New trains must appear here as soon as they are saved.
export const dynamic = "force-dynamic"

export default async function TrainsPage() {
  // Staff-only: a passenger typing this URL is sent home by the guard.
  await requireRole(["OPERATOR", "ADMIN"], "/")
  const { trains, error } = await loadTrains()

  return (
    <div className="mx-auto max-w-6xl">
      <DashboardPageHeader
        kicker="Operations"
        title="Trains"
        description="Every train in the system, with its route, schedule, fare, and seats left. Create a train and it is saved with your account as its creator."
        actions={
          <Link
            href="/dashboard/trains/new"
            className="inline-flex h-10 items-center gap-2 border border-navy bg-navy px-4 text-sm font-medium text-white transition-colors hover:bg-navy/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
          >
            <Plus className="size-4" aria-hidden="true" />
            New train
          </Link>
        }
      />

      <TrainList trains={trains} error={error} />
    </div>
  )
}
