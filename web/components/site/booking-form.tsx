"use client"

import { useRouter } from "next/navigation"
import { useRef, useState, type FormEvent, type ReactNode } from "react"
import { ArrowRight, CheckCircle2, Minus, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { formatDepartureDate } from "@/lib/train-search"
import { formatFare } from "@/lib/trains"
import { cn } from "@/lib/utils"

type BookingFormProps = {
  trainId: string
  trainName?: string
  trainNumber?: string
  departureTime?: string
  arrivalTime?: string
  timezone?: string
  fareMinor?: number
  currency?: string
  initialQuantity: number
  maxQuantity?: number
  origin: string
  destination: string
  departureDate: string
  accountName: string
}

type SavedBooking = {
  id: string
  status: string
  quantity: number
}

const MAX_QUANTITY = 100

const inputClasses =
  "mt-2 h-12 w-full border border-navy/20 bg-cloud px-3.5 text-base text-navy outline-none transition-colors placeholder:text-navy/65 focus:border-blue focus:bg-white focus:ring-2 focus:ring-blue/15"
const inputErrorClasses =
  "border-red-400 focus:border-red-500 focus:ring-red-500/10"

function clampQuantity(value: number, max: number) {
  if (!Number.isFinite(value) || max <= 0) {
    return 1
  }

  return Math.min(Math.max(Math.trunc(value), 1), max)
}

function bookingFromResponse(value: unknown): SavedBooking | null {
  if (typeof value !== "object" || value === null) {
    return null
  }

  const booking = (value as { booking?: unknown }).booking
  if (typeof booking !== "object" || booking === null) {
    return null
  }

  const { id, status, quantity } = booking as Record<string, unknown>
  if (
    typeof id !== "string" ||
    id.length === 0 ||
    typeof status !== "string" ||
    typeof quantity !== "number" ||
    !Number.isSafeInteger(quantity) ||
    quantity < 1
  ) {
    return null
  }

  return { id, status, quantity }
}

function apiErrorMessage(value: unknown) {
  if (typeof value !== "object" || value === null) {
    return null
  }

  const error = (value as { error?: unknown }).error
  if (typeof error !== "object" || error === null) {
    return null
  }

  const message = (error as { message?: unknown }).message
  return typeof message === "string" && message.trim().length > 0
    ? message
    : null
}

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string
  label: string
  hint?: string
  error?: string
  children: ReactNode
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-navy">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-red-700">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-navy/65">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export function BookingForm({
  trainId,
  trainName,
  trainNumber,
  departureTime,
  arrivalTime,
  timezone = "Asia/Dhaka",
  fareMinor,
  currency = "BDT",
  initialQuantity,
  maxQuantity,
  origin,
  destination,
  departureDate,
  accountName,
}: BookingFormProps) {
  const router = useRouter()
  const soldOut = maxQuantity === 0
  const limit = soldOut
    ? 0
    : Math.min(Math.max(maxQuantity ?? MAX_QUANTITY, 1), MAX_QUANTITY)
  const initialCount = soldOut ? 1 : clampQuantity(initialQuantity, limit)
  const [quantity, setQuantity] = useState(initialCount)
  const [names, setNames] = useState<string[]>(() =>
    Array.from({ length: initialCount }, (_, index) =>
      index === 0 ? accountName.trim() : ""
    )
  )
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [saved, setSaved] = useState<SavedBooking | null>(null)
  const [pending, setPending] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const idempotency = useRef<{ fingerprint: string; key: string } | null>(null)

  function changeQuantity(next: number) {
    if (soldOut) {
      return
    }
    const value = clampQuantity(next, limit)
    setQuantity(value)
    setNames((current) => {
      if (value === current.length) {
        return current
      }
      if (value < current.length) {
        return current.slice(0, value)
      }
      return [
        ...current,
        ...Array.from({ length: value - current.length }, () => ""),
      ]
    })
    setFieldErrors({})
    setSaved(null)
    setSubmitError(null)
  }

  function changeName(index: number, value: string) {
    setNames((current) =>
      current.map((name, position) => (position === index ? value : name))
    )
    setSaved(null)
    setSubmitError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (soldOut) {
      setSubmitError("No seats remain on this train.")
      return
    }

    const passengerNames = names.map((name) => name.trim())
    const errors: Record<string, string> = {}

    if (!trainId) {
      errors.trainId = "Select a train from the search results first."
    }
    if (quantity < 1 || quantity > limit) {
      errors.quantity = `Choose between 1 and ${limit} ticket${limit === 1 ? "" : "s"}.`
    }
    if (passengerNames.length !== quantity) {
      errors.passengerNames = `Add exactly ${quantity} passenger name${quantity === 1 ? "" : "s"}.`
    }
    passengerNames.forEach((name, index) => {
      if (!name) {
        errors[`passenger-${index + 1}`] = "Enter a passenger name."
      }
    })

    setFieldErrors(errors)

    const firstInvalid = Object.keys(errors)[0]
    if (firstInvalid) {
      setSaved(null)
      setSubmitError(null)
      event.currentTarget
        .querySelector<HTMLInputElement>(`[data-field="${firstInvalid}"]`)
        ?.focus()
      return
    }

    const payload = { trainId, quantity, passengerNames }
    const requestBody = JSON.stringify(payload)
    if (idempotency.current?.fingerprint !== requestBody) {
      idempotency.current = {
        fingerprint: requestBody,
        key: crypto.randomUUID(),
      }
    }

    setPending(true)
    setSubmitError(null)
    setSaved(null)

    try {
      const response = await fetch("/api/v1/bookings", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json",
          "Idempotency-Key": idempotency.current.key,
        },
        body: requestBody,
      })
      const body = await response.json().catch(() => null)

      if (!response.ok) {
        setSubmitError(
          apiErrorMessage(body) ?? "Could not save the booking. Try again."
        )
        return
      }

      const booking = bookingFromResponse(body)
      if (!booking) {
        setSubmitError("The API returned an unexpected booking response.")
        return
      }

      setSaved(booking)
      router.push(`/payment/${booking.id}`)
    } catch {
      setSubmitError(
        "Could not reach the API. Check that it is running, then try again."
      )
    } finally {
      setPending(false)
    }
  }

  const estimatedTotalMinor =
    typeof fareMinor === "number" && Number.isSafeInteger(fareMinor * quantity)
      ? fareMinor * quantity
      : null

  return (
    <section
      aria-labelledby="booking-form-heading"
      className="mt-8 border border-navy/15 bg-white"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-navy/10 bg-cream px-5 py-3">
        <div>
          <h2
            id="booking-form-heading"
            className="font-heading text-lg font-semibold text-navy"
          >
            {trainName
              ? `${trainName}${trainNumber ? ` (${trainNumber})` : ""}`
              : "Passenger details"}
          </h2>
          {departureTime && arrivalTime ? (
            <p className="mt-0.5 text-xs text-navy/65">
              Schedule: {departureTime}–{arrivalTime} ({timezone})
            </p>
          ) : null}
        </div>
        <p className="text-xs text-navy/70">
          {pending
            ? "Saving…"
            : saved
              ? "Saved as pending payment"
              : "Not saved yet"}
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="p-5 md:p-7">
        <dl className="grid gap-px bg-navy/10 sm:grid-cols-4">
          <div className="bg-white px-4 py-3">
            <dt className="text-xs text-navy/60">Route</dt>
            <dd className="mt-1 font-heading text-base font-semibold text-navy">
              {origin || "Any station"} → {destination || "Any station"}
            </dd>
          </div>
          <div className="bg-white px-4 py-3">
            <dt className="text-xs text-navy/60">Departure</dt>
            <dd className="mt-1 font-heading text-base font-semibold text-navy">
              {formatDepartureDate(departureDate) || "Not set"}
            </dd>
          </div>
          <div className="bg-white px-4 py-3">
            <dt className="text-xs text-navy/60">Seats left</dt>
            <dd className="mt-1 font-heading text-base font-semibold text-navy">
              {maxQuantity ?? "—"}
              <span className="ml-1 font-sans text-xs font-normal text-navy/60">
                advisory
              </span>
            </dd>
          </div>
          <div className="bg-white px-4 py-3">
            <dt className="text-xs text-navy/60">Estimated total</dt>
            <dd className="mt-1 font-heading text-base font-semibold text-navy">
              {estimatedTotalMinor !== null
                ? formatFare(estimatedTotalMinor, currency)
                : "—"}
            </dd>
          </div>
        </dl>

        {soldOut ? (
          <div
            role="alert"
            className="mt-6 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            No seats currently remain on this train (0 seats left, advisory).
            You cannot submit a booking right now.
          </div>
        ) : null}

        <p className="mt-3 text-xs break-all text-navy/60">
          Selected train ID: <span className="font-mono">{trainId}</span>
        </p>

        <div className="mt-7 grid gap-6 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <Field
            id="quantity"
            label="Ticket quantity"
            hint={
              soldOut
                ? "0 seats left on this train."
                : `Choose 1 to ${limit} tickets. Seat availability is checked again before confirmation.`
            }
            error={fieldErrors.quantity}
          >
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => changeQuantity(quantity - 1)}
                disabled={soldOut || quantity <= 1}
                aria-label="Remove one ticket"
                className="grid size-12 shrink-0 place-items-center border border-navy/20 text-navy transition-colors hover:border-blue hover:text-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue disabled:pointer-events-none disabled:opacity-40"
              >
                <Minus className="size-4" aria-hidden="true" />
              </button>
              <input
                id="quantity"
                name="quantity"
                data-field="quantity"
                type="number"
                min={1}
                max={Math.max(1, limit)}
                step={1}
                disabled={soldOut}
                inputMode="numeric"
                value={quantity}
                onChange={(event) =>
                  changeQuantity(Number.parseInt(event.target.value, 10))
                }
                aria-invalid={Boolean(fieldErrors.quantity)}
                aria-describedby={
                  fieldErrors.quantity ? "quantity-error" : "quantity-hint"
                }
                className={cn(
                  inputClasses,
                  "mt-0 h-12 w-16 [appearance:textfield] text-center [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
                  fieldErrors.quantity && inputErrorClasses
                )}
              />
              <button
                type="button"
                onClick={() => changeQuantity(quantity + 1)}
                disabled={soldOut || quantity >= limit}
                aria-label="Add one ticket"
                className="grid size-12 shrink-0 place-items-center border border-navy/20 text-navy transition-colors hover:border-blue hover:text-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue disabled:pointer-events-none disabled:opacity-40"
              >
                <Plus className="size-4" aria-hidden="true" />
              </button>
            </div>
          </Field>

          <div>
            <p className="text-sm font-medium text-navy">Passenger names</p>
            <p className="mt-1 text-xs text-navy/65">
              One name for each ticket, exactly as it should appear on the
              ticket.
            </p>

            {fieldErrors.passengerNames ? (
              <p role="alert" className="mt-2 text-xs text-red-700">
                {fieldErrors.passengerNames}
              </p>
            ) : null}

            <div className="mt-3 space-y-4">
              {names.map((name, index) => {
                const fieldId = `passenger-${index + 1}`
                const error = fieldErrors[fieldId]

                return (
                  <Field
                    key={fieldId}
                    id={fieldId}
                    label={
                      index === 0
                        ? "Passenger 1 (you)"
                        : `Passenger ${index + 1}`
                    }
                    hint={
                      index === 0
                        ? "Pre-filled from your account. Edit it if needed."
                        : undefined
                    }
                    error={error}
                  >
                    <input
                      id={fieldId}
                      name="passengerNames"
                      data-field={fieldId}
                      type="text"
                      autoComplete={index === 0 ? "name" : "off"}
                      maxLength={80}
                      disabled={soldOut}
                      placeholder="Full name"
                      value={name}
                      onChange={(event) =>
                        changeName(index, event.target.value)
                      }
                      aria-invalid={Boolean(error)}
                      aria-describedby={
                        error
                          ? `${fieldId}-error`
                          : index === 0
                            ? `${fieldId}-hint`
                            : undefined
                      }
                      className={cn(inputClasses, error && inputErrorClasses)}
                    />
                  </Field>
                )
              })}
            </div>
          </div>
        </div>

        {submitError ? (
          <div
            role="alert"
            className="mt-7 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {submitError}
          </div>
        ) : null}

        {saved ? (
          <div
            role="status"
            aria-live="polite"
            className="mt-7 flex gap-3 border border-lime/60 bg-lime/10 px-4 py-3 text-sm text-navy"
          >
            <CheckCircle2
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <p>
              Booking for {saved.quantity} passenger
              {saved.quantity === 1 ? "" : "s"} saved. Booking ID:{" "}
              <span className="font-mono break-all">{saved.id}</span>. Status:
              pending payment (unpaid). No seats were held.
            </p>
          </div>
        ) : null}

        <div className="mt-7 flex flex-col gap-3 border-t border-navy/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-navy/65">
            Your booking is saved as pending payment. Seat availability is only
            guaranteed when payment succeeds.
          </p>
          <Button
            type="submit"
            disabled={pending || soldOut}
            className="h-12 w-full rounded-[2px] bg-blue px-7 text-sm font-semibold text-white hover:bg-blue/90 focus-visible:ring-2 focus-visible:ring-blue focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60 sm:w-auto"
          >
            {pending ? "Saving…" : "Save booking"}
            {pending ? null : (
              <ArrowRight className="size-4" aria-hidden="true" />
            )}
          </Button>
        </div>
      </form>
    </section>
  )
}
