import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { AlertCircle, ArrowLeft } from "lucide-react"

import { DashboardPageHeader } from "@/components/dashboard/page-header"
import { TrainForm } from "@/components/dashboard/train-form"
import { requireRole } from "@/lib/session"
import { loadTrain } from "@/lib/train-data"

export const metadata: Metadata = {
  title: "Update train",
}

// The form should start from the current live values.
export const dynamic = "force-dynamic"

const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/

type UpdateTrainPageProps = {
  params: Promise<{ id: string }>
}

export default async function UpdateTrainPage({
  params,
}: UpdateTrainPageProps) {
  // PERM-007: Operators and Admins may update trains.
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

      <div className="mt-5">
        <DashboardPageHeader
          kicker="Operations"
          title={train ? `Update ${train.name}` : "Update train"}
          description="Change schedule fields or fare. Capacity stays fixed at 100 and confirmed bookings keep their original paid details."
        />
      </div>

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
        <div className="mt-8 max-w-3xl">
          <TrainForm train={train} />
        </div>
      )}
    </div>
  )
}
