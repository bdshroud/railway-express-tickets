import type { Metadata } from "next"
import Link from "next/link"
import { Ban } from "lucide-react"

import { Navbar } from "@/components/site/navbar"

export const metadata: Metadata = {
  title: "Payment cancelled",
}

export default function PaymentCancelPage() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="min-h-[calc(100vh-4.5rem)] bg-cream">
        <div className="mx-auto max-w-2xl px-5 py-14 md:px-8">
          <div className="border border-navy/15 bg-white px-6 py-8">
            <span className="grid size-11 place-items-center bg-amber-50 text-amber-700">
              <Ban className="size-5" aria-hidden="true" />
            </span>
            <h1 className="mt-5 font-heading text-2xl font-semibold tracking-[-0.03em] text-navy">
              Payment cancelled
            </h1>
            <p className="mt-2 text-sm leading-6 text-navy/65">
              You cancelled the payment. Your booking is still waiting for
              payment, so you can try again whenever you are ready.
            </p>
            <Link
              href="/dashboard/my-bookings"
              className="mt-6 inline-flex h-10 items-center justify-center rounded-[2px] bg-blue px-5 text-sm font-semibold text-white hover:bg-blue/90"
            >
              View my bookings
            </Link>
          </div>
        </div>
      </main>
    </>
  )
}
