import type { Metadata } from "next"
import Link from "next/link"
import { XCircle } from "lucide-react"

import { Navbar } from "@/components/site/navbar"

export const metadata: Metadata = {
  title: "Payment failed",
}

export default function PaymentFailurePage() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="min-h-[calc(100vh-4.5rem)] bg-cream">
        <div className="mx-auto max-w-2xl px-5 py-14 md:px-8">
          <div className="border border-red-200 bg-white px-6 py-8">
            <span className="grid size-11 place-items-center bg-red-50 text-red-700">
              <XCircle className="size-5" aria-hidden="true" />
            </span>
            <h1 className="mt-5 font-heading text-2xl font-semibold tracking-[-0.03em] text-navy">
              Payment failed
            </h1>
            <p className="mt-2 text-sm leading-6 text-navy/65">
              Your payment was not completed. Please try again from your
              booking.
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
