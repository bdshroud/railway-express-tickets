"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  AuthField,
  authInputClasses,
  authInputErrorClasses,
} from "@/components/auth/field"
import { authPathWithReturn } from "@/lib/auth-redirect"
import { authClient } from "@/lib/auth-client"
import { isStaffRole } from "@/lib/users"
import { cn } from "@/lib/utils"

type FieldErrors = {
  email?: string
  password?: string
}

function signInErrorMessage(error: {
  code?: string
  status: number
  message?: string
}) {
  // Better Auth uses the same code for unknown accounts and wrong passwords,
  // so the message never reveals which one failed.
  if (error.code === "INVALID_EMAIL_OR_PASSWORD") {
    return "Email or password is incorrect. Try again."
  }

  switch (error.code) {
    case "INVALID_EMAIL":
      return "Enter a valid email address."
    default:
      break
  }

  if (error.status === 429) {
    return "Too many sign-in attempts. Wait a moment, then try again."
  }

  return error.message ?? "We could not sign you in. Please try again."
}

export function SignInForm({ returnTo = "/" }: { returnTo?: string }) {
  const router = useRouter()
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)

    const form = event.currentTarget
    const data = new FormData(form)
    const email = String(data.get("email") ?? "")
      .trim()
      .toLowerCase()
    const password = String(data.get("password") ?? "")

    const errors: FieldErrors = {}
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = "Enter a valid email address."
    }
    if (password.length === 0) {
      errors.password = "Enter your password."
    }

    setFieldErrors(errors)
    const firstInvalid = Object.keys(errors)[0]
    if (firstInvalid) {
      form.querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)?.focus()
      return
    }

    setPending(true)
    try {
      // Role is never sent: the API reads it from the account record.
      const { data, error } = await authClient.signIn.email({ email, password })

      if (error) {
        setFormError(signInErrorMessage(error))
        setPending(false)
        return
      }

      // UC-002: staff continue into the staff console; passengers resume the
      // booking flow that sent them here.
      const role = (data?.user as { role?: unknown } | undefined)?.role
      router.replace(isStaffRole(role) ? "/dashboard" : returnTo)
      router.refresh()
    } catch {
      setFormError("We could not sign you in right now. Please try again.")
      setPending(false)
    }
  }

  return (
    <div>
      <p className="text-xs font-semibold tracking-[0.18em] text-navy/65 uppercase">
        Welcome back
      </p>
      <h2
        id="signin-heading"
        className="mt-3 font-heading text-[clamp(2rem,3vw,2.6rem)] leading-[1.05] font-semibold tracking-[-0.04em]"
      >
        Sign in to book your next journey
      </h2>
      <p className="mt-3 max-w-sm text-sm leading-6 text-navy/65">
        Use the email and password you signed up with. Searching trains stays
        open to everyone.
      </p>

      <form
        onSubmit={handleSubmit}
        noValidate
        aria-busy={pending}
        className="mt-7 space-y-5"
      >
        {formError ? (
          <div
            role="alert"
            className="flex gap-3 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <p>{formError}</p>
          </div>
        ) : null}

        <AuthField id="email" label="Email address" error={fieldErrors.email}>
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            maxLength={254}
            placeholder="you@example.com"
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "email-error" : undefined}
            className={cn(
              authInputClasses,
              fieldErrors.email && authInputErrorClasses
            )}
          />
        </AuthField>

        <AuthField id="password" label="Password" error={fieldErrors.password}>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              maxLength={128}
              placeholder="Enter your password"
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password ? "password-error" : undefined
              }
              className={cn(
                authInputClasses,
                "pr-11",
                fieldErrors.password && authInputErrorClasses
              )}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center text-navy/65 transition-colors hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
            >
              {showPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </AuthField>

        <Button
          type="submit"
          disabled={pending}
          className="h-12 w-full rounded-[2px] bg-blue px-6 text-sm font-semibold text-white hover:bg-blue/90 focus-visible:ring-2 focus-visible:ring-blue focus-visible:ring-offset-2"
        >
          {pending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : null}
          {pending ? "Signing in..." : "Sign in"}
          {pending ? null : (
            <ArrowRight className="size-4" aria-hidden="true" />
          )}
        </Button>
      </form>

      <p className="mt-6 border-t border-navy/10 pt-5 text-center text-sm text-navy/65">
        New to Railway Express?{" "}
        <Link
          href={authPathWithReturn("/sign-up", returnTo)}
          className="font-semibold text-blue underline-offset-4 hover:underline focus-visible:rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
        >
          Create a passenger account
        </Link>
      </p>

      <div className="mt-5 flex items-start gap-2.5 text-xs leading-5 text-navy/65">
        <ShieldCheck
          className="mt-0.5 size-4 shrink-0 text-blue"
          aria-hidden="true"
        />
        <p>
          Passengers and staff use this same form. What you can open after
          signing in follows the role on your account.
        </p>
      </div>
    </div>
  )
}
