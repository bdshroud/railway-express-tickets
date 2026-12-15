"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  AuthField,
  authInputClasses,
  authInputErrorClasses,
} from "@/components/auth/field"
import { authPathWithReturn } from "@/lib/auth-redirect"
import { authClient } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

type FieldErrors = {
  name?: string
  email?: string
  password?: string
  confirmPassword?: string
}

function signUpErrorMessage(code: string | undefined, fallback: string) {
  switch (code) {
    case "USER_ALREADY_EXISTS":
      return "An account already exists for this email. Sign in instead."
    case "INVALID_EMAIL":
      return "Enter a valid email address."
    case "PASSWORD_TOO_SHORT":
      return "Use a password with at least 8 characters."
    default:
      return fallback
  }
}

export function SignUpForm({ returnTo = "/" }: { returnTo?: string }) {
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
    const name = String(data.get("name") ?? "").trim()
    const email = String(data.get("email") ?? "")
      .trim()
      .toLowerCase()
    const password = String(data.get("password") ?? "")
    const confirmPassword = String(data.get("confirmPassword") ?? "")

    const errors: FieldErrors = {}
    if (name.length < 2) {
      errors.name = "Enter your full name."
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = "Enter a valid email address."
    }
    if (password.length < 8) {
      errors.password = "Use at least 8 characters."
    }
    if (password !== confirmPassword) {
      errors.confirmPassword = "Passwords do not match."
    }

    setFieldErrors(errors)
    const firstInvalid = Object.keys(errors)[0]
    if (firstInvalid) {
      form.querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)?.focus()
      return
    }

    setPending(true)
    try {
      // Role is intentionally omitted: Better Auth assigns PASSENGER server-side.
      const { error } = await authClient.signUp.email({
        name,
        email,
        password,
      })

      if (error) {
        setFormError(
          signUpErrorMessage(
            error.code,
            error.message ??
              "We could not create your account. Please try again."
          )
        )
        return
      }

      router.replace(returnTo)
      router.refresh()
    } catch {
      setFormError(
        "We could not create your account right now. Please try again."
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <div>
      <h2
        id="signup-heading"
        className="font-heading text-[clamp(2rem,3vw,2.6rem)] leading-[1.05] font-semibold tracking-[-0.04em]"
      >
        Create your passenger account
      </h2>
      <p className="mt-3 max-w-sm text-sm leading-6 text-navy/65">
        New accounts start with passenger access. You can book as soon as you
        are signed in.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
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

        <AuthField id="name" label="Full name" error={fieldErrors.name}>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            maxLength={80}
            placeholder="As it should appear on your account"
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={fieldErrors.name ? "name-error" : undefined}
            className={cn(
              authInputClasses,
              fieldErrors.name && authInputErrorClasses
            )}
          />
        </AuthField>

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

        <div className="grid gap-5 sm:grid-cols-2">
          <AuthField
            id="password"
            label="Password"
            hint="8 characters or more"
            error={fieldErrors.password}
          >
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                placeholder="Create a password"
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  fieldErrors.password ? "password-error" : "password-hint"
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

          <AuthField
            id="confirmPassword"
            label="Confirm password"
            error={fieldErrors.confirmPassword}
          >
            <input
              id="confirmPassword"
              name="confirmPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              placeholder="Repeat your password"
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              aria-describedby={
                fieldErrors.confirmPassword
                  ? "confirmPassword-error"
                  : undefined
              }
              className={cn(
                authInputClasses,
                fieldErrors.confirmPassword && authInputErrorClasses
              )}
            />
          </AuthField>
        </div>

        <Button
          type="submit"
          disabled={pending}
          className="h-12 w-full rounded-[2px] bg-blue px-6 text-sm font-semibold text-white hover:bg-blue/90 focus-visible:ring-2 focus-visible:ring-blue focus-visible:ring-offset-2"
        >
          {pending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : null}
          {pending ? "Creating account..." : "Create passenger account"}
          {pending ? null : (
            <ArrowRight className="size-4" aria-hidden="true" />
          )}
        </Button>
      </form>

      <p className="mt-6 border-t border-navy/10 pt-5 text-center text-sm text-navy/65">
        Already have an account?{" "}
        <Link
          href={authPathWithReturn("/sign-in", returnTo)}
          className="font-semibold text-blue underline-offset-4 hover:underline focus-visible:rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
        >
          Sign in
        </Link>
      </p>
    </div>
  )
}
