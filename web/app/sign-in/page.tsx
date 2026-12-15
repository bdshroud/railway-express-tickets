import type { Metadata } from "next"
import { Check } from "lucide-react"

import { AuthShell } from "@/components/auth/auth-shell"
import { SignInForm } from "@/components/auth/sign-in-form"
import { safeReturnPath } from "@/lib/auth-redirect"

export const metadata: Metadata = {
  title: "Sign in — Railway Express",
  description:
    "Sign in to your Railway Express account to book train tickets across Bangladesh and keep your booking history in one place.",
}

const included = [
  "Book seats on available trains",
  "See your own booking history",
  "Pay in BDT, on Bangladesh time",
]

function SignInAside() {
  return (
    <div className="mt-9 hidden border-t border-navy/15 pt-5 sm:block">
      <p className="text-xs text-navy/65">Ready when you are</p>

      <ul className="mt-4 space-y-3">
        {included.map((item) => (
          <li
            key={item}
            className="flex items-center gap-3 text-sm text-navy/80"
          >
            <span className="grid size-5 shrink-0 place-items-center border border-navy/20 text-blue">
              <Check className="size-3" strokeWidth={2.5} aria-hidden="true" />
            </span>
            {item}
          </li>
        ))}
      </ul>

      <dl className="mt-7 grid grid-cols-3 gap-4 border-t border-navy/15 pt-5">
        <div>
          <dt className="text-xs text-navy/65">Role</dt>
          <dd className="mt-1 text-sm font-medium">From account</dd>
        </div>
        <div>
          <dt className="text-xs text-navy/65">Fares</dt>
          <dd className="mt-1 text-sm font-medium">BDT</dd>
        </div>
        <div>
          <dt className="text-xs text-navy/65">Times</dt>
          <dd className="mt-1 text-sm font-medium">Bangladesh</dd>
        </div>
      </dl>
    </div>
  )
}

type SignInPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const returnTo = safeReturnPath((await searchParams).redirect)
  const returningToBooking = returnTo.startsWith("/booking")

  return (
    <AuthShell
      title="Your seat is waiting."
      description="Sign in to pick up where you left off, book seats, and keep every journey in one place."
      aside={<SignInAside />}
      note={
        returningToBooking
          ? "After sign-in you'll return to your selected train with the same search."
          : "One sign-in for passengers and staff. What opens after sign-in follows the role stored on your account."
      }
    >
      <SignInForm returnTo={returnTo} />
    </AuthShell>
  )
}
