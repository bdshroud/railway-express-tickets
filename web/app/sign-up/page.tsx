import type { Metadata } from "next"

import { AuthShell } from "@/components/auth/auth-shell"
import { SignUpForm } from "@/components/auth/sign-up-form"
import { safeReturnPath } from "@/lib/auth-redirect"

export const metadata: Metadata = {
  title: "Create a passenger account — Railway Express",
  description:
    "Create a Railway Express account to book train tickets across Bangladesh and keep your booking history in one place.",
}

type SignUpPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function SignUpPage({ searchParams }: SignUpPageProps) {
  const returnTo = safeReturnPath((await searchParams).redirect)
  const returningToBooking = returnTo.startsWith("/booking")

  return (
    <AuthShell
      title="One account, every platform."
      description="Create a passenger account to book seats and keep your booking history together. Searching trains stays open to everyone."
      note={
        returningToBooking
          ? "After sign-up you'll return to your selected train with the same search."
          : undefined
      }
    >
      <SignUpForm returnTo={returnTo} />
    </AuthShell>
  )
}
