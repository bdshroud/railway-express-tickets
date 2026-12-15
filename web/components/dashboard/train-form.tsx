"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  RotateCcw,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

type Draft = {
  name: string
  number: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
  fare: string
}

type FieldErrors = Partial<Record<keyof Draft, string>>

export type EditableTrain = {
  id: string
  name: string
  number: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
  fareMinor: number
}

function draftFromTrain(train: EditableTrain): Draft {
  return {
    name: train.name,
    number: train.number,
    origin: train.origin,
    destination: train.destination,
    departureTime: train.departureTime,
    arrivalTime: train.arrivalTime,
    fare: (train.fareMinor / 100).toFixed(2),
  }
}

const EMPTY_DRAFT: Draft = {
  name: "",
  number: "",
  origin: "",
  destination: "",
  departureTime: "",
  arrivalTime: "",
  fare: "",
}

function validate(draft: Draft): FieldErrors {
  const errors: FieldErrors = {}

  if (!draft.name.trim()) {
    errors.name = "Enter the train name."
  }
  if (!draft.number.trim()) {
    errors.number = "Enter the train number."
  }
  if (!draft.origin.trim()) {
    errors.origin = "Enter the origin station."
  }
  if (!draft.destination.trim()) {
    errors.destination = "Enter the destination station."
  }
  if (!draft.departureTime) {
    errors.departureTime = "Choose the departure time."
  }
  if (!draft.arrivalTime) {
    errors.arrivalTime = "Choose the arrival time."
  }

  const fare = Number(draft.fare)
  if (!draft.fare.trim()) {
    errors.fare = "Enter the fare in BDT."
  } else if (!Number.isFinite(fare) || fare <= 0) {
    errors.fare = "Enter a fare greater than 0."
  }

  return errors
}

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: keyof Draft
  label: string
  hint?: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-navy/70">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

function saveErrorMessage(status: number, body: unknown, isUpdate: boolean) {
  const error = (body as { error?: { message?: string } } | null)?.error
  const action = isUpdate ? "update" : "create"

  if (status === 401) {
    return `Your session expired. Sign in again, then ${action} the train.`
  }
  if (status === 403) {
    return error?.message ?? `You do not have permission to ${action} trains.`
  }
  return error?.message ?? "The train could not be saved. Please try again."
}

export function TrainForm({
  train,
}: {
  train?: EditableTrain
} = {}) {
  const router = useRouter()
  const isUpdate = Boolean(train)
  const initialDraft = train ? draftFromTrain(train) : EMPTY_DRAFT
  const [draft, setDraft] = useState<Draft>(initialDraft)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [saved, setSaved] = useState<Draft | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((previous) => ({ ...previous, [key]: value }))
    setSaved(null)
    setSaveError(null)
    setErrors((previous) => {
      if (!previous[key]) {
        return previous
      }
      const next = { ...previous }
      delete next[key]
      return next
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (pending) {
      return
    }

    const nextErrors = validate(draft)
    setErrors(nextErrors)
    setSaveError(null)

    const firstInvalid = (Object.keys(nextErrors) as (keyof Draft)[])[0]
    if (firstInvalid) {
      setSaved(null)
      event.currentTarget
        .querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)
        ?.focus()
      return
    }

    const fare = Number(draft.fare)
    const payload = {
      name: draft.name.trim(),
      number: draft.number.trim(),
      origin: draft.origin.trim(),
      destination: draft.destination.trim(),
      departureTime: draft.departureTime,
      arrivalTime: draft.arrivalTime,
      fare: { amountMinor: Math.round(fare * 100), currency: "BDT" },
    }

    setPending(true)
    try {
      const response = await fetch(
        train ? `/api/v1/trains/${train.id}` : "/api/v1/trains",
        {
          method: train ? "PATCH" : "POST",
          headers: {
            "content-type": "application/json",
            accept: "application/json",
          },
          body: JSON.stringify(payload),
        }
      )
      const body = await response.json().catch(() => null)

      if (!response.ok) {
        setSaveError(saveErrorMessage(response.status, body, isUpdate))
        return
      }

      if (train) {
        // Return to the list so the refreshed row shows the new values.
        router.push("/dashboard/trains")
        router.refresh()
        return
      }

      setSaved({
        ...draft,
        name: payload.name,
        number: payload.number,
        origin: payload.origin,
        destination: payload.destination,
      })
      setDraft(EMPTY_DRAFT)
      setErrors({})
    } catch {
      setSaveError(
        "Could not reach the API. Check that it is running, then try again."
      )
    } finally {
      setPending(false)
    }
  }

  function handleReset() {
    setDraft(train ? draftFromTrain(train) : EMPTY_DRAFT)
    setErrors({})
    setSaved(null)
    setSaveError(null)
  }

  const savedFare = saved ? Number(saved.fare) : null
  const savedFareMinor =
    savedFare !== null && Number.isFinite(savedFare)
      ? Math.round(savedFare * 100)
      : null

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} noValidate>
        <Card>
          <CardHeader>
            <CardTitle>{train ? "Update train" : "New train"}</CardTitle>
            <CardDescription>
              {train
                ? "Change the route, schedule, or fare. Capacity stays fixed at 100 and confirmed bookings are not affected."
                : "Enter the route, schedule, and fare. All times are Bangladesh time (Asia/Dhaka). The train is saved with your account as its creator."}
            </CardDescription>
          </CardHeader>

          <CardContent className="grid gap-5 md:grid-cols-2">
            <Field
              id="name"
              label="Train name"
              hint="For example, Dhaka Express."
              error={errors.name}
            >
              <Input
                id="name"
                name="name"
                value={draft.name}
                onChange={(event) => update("name", event.target.value)}
                placeholder="Dhaka Express"
                autoComplete="off"
                maxLength={80}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "name-error" : "name-hint"}
                className="h-10"
              />
            </Field>

            <Field
              id="number"
              label="Train number"
              hint="For example, EX-101."
              error={errors.number}
            >
              <Input
                id="number"
                name="number"
                value={draft.number}
                onChange={(event) => update("number", event.target.value)}
                placeholder="EX-101"
                autoComplete="off"
                maxLength={40}
                aria-invalid={Boolean(errors.number)}
                aria-describedby={errors.number ? "number-error" : "number-hint"}
                className="h-10"
              />
            </Field>

            <Field id="origin" label="Origin" error={errors.origin}>
              <Input
                id="origin"
                name="origin"
                value={draft.origin}
                onChange={(event) => update("origin", event.target.value)}
                placeholder="Dhaka"
                autoComplete="off"
                maxLength={80}
                aria-invalid={Boolean(errors.origin)}
                aria-describedby={errors.origin ? "origin-error" : undefined}
                className="h-10"
              />
            </Field>

            <Field id="destination" label="Destination" error={errors.destination}>
              <Input
                id="destination"
                name="destination"
                value={draft.destination}
                onChange={(event) => update("destination", event.target.value)}
                placeholder="Chattogram"
                autoComplete="off"
                maxLength={80}
                aria-invalid={Boolean(errors.destination)}
                aria-describedby={
                  errors.destination ? "destination-error" : undefined
                }
                className="h-10"
              />
            </Field>

            <Field
              id="departureTime"
              label="Departure time"
              error={errors.departureTime}
            >
              <Input
                id="departureTime"
                name="departureTime"
                type="time"
                value={draft.departureTime}
                onChange={(event) =>
                  update("departureTime", event.target.value)
                }
                aria-invalid={Boolean(errors.departureTime)}
                aria-describedby={
                  errors.departureTime ? "departureTime-error" : undefined
                }
                className="h-10"
              />
            </Field>

            <Field
              id="arrivalTime"
              label="Arrival time"
              error={errors.arrivalTime}
            >
              <Input
                id="arrivalTime"
                name="arrivalTime"
                type="time"
                value={draft.arrivalTime}
                onChange={(event) => update("arrivalTime", event.target.value)}
                aria-invalid={Boolean(errors.arrivalTime)}
                aria-describedby={
                  errors.arrivalTime ? "arrivalTime-error" : undefined
                }
                className="h-10"
              />
            </Field>

            <Field
              id="fare"
              label="Fare (BDT)"
              hint="Whole taka or decimals, for example 850 or 850.50."
              error={errors.fare}
            >
              <Input
                id="fare"
                name="fare"
                type="number"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                value={draft.fare}
                onChange={(event) => update("fare", event.target.value)}
                placeholder="850"
                aria-invalid={Boolean(errors.fare)}
                aria-describedby={errors.fare ? "fare-error" : "fare-hint"}
                className="h-10"
              />
            </Field>

            <div className="space-y-1.5">
              <Label htmlFor="capacity">Capacity</Label>
              <Input
                id="capacity"
                name="capacity"
                value="100 seats"
                readOnly
                disabled
                aria-describedby="capacity-hint"
                className="h-10"
              />
              <p id="capacity-hint" className="text-xs text-navy/70">
                Fixed at 100 by the system. It is not sent with the form and
                cannot be edited.
              </p>
            </div>
          </CardContent>

          <CardFooter className="justify-between gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={handleReset}
              disabled={pending}
              className="h-10 px-4"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              {train ? "Reset changes" : "Clear form"}
            </Button>
            <Button
              type="submit"
              disabled={pending}
              aria-busy={pending}
              className="h-10 bg-blue px-5 text-white"
            >
              {pending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : null}
              {pending ? "Saving..." : train ? "Save changes" : "Create train"}
            </Button>
          </CardFooter>
        </Card>
      </form>

      {saveError ? (
        <div
          role="alert"
          className="flex items-start gap-3 border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <p>{saveError}</p>
        </div>
      ) : null}

      {saved ? (
        <div
          role="status"
          className="flex items-start gap-3 border border-lime/60 bg-lime/15 p-4 text-sm text-navy"
        >
          <CheckCircle2
            className="mt-0.5 size-5 shrink-0 text-navy"
            aria-hidden="true"
          />
          <div className="space-y-3">
            <div>
              <p className="font-semibold">Train saved.</p>
              <p className="mt-1 text-navy/70">
                The train is in the database and owned by your account, so you
                can edit it later.
              </p>
            </div>

            <dl className="grid gap-x-6 gap-y-1.5 text-navy/80 sm:grid-cols-2">
              <div className="flex gap-2">
                <dt className="font-medium">Name:</dt>
                <dd>{saved.name}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="font-medium">Number:</dt>
                <dd>{saved.number}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="font-medium">Route:</dt>
                <dd>
                  {saved.origin} → {saved.destination}
                </dd>
              </div>
              <div className="flex gap-2">
                <dt className="font-medium">Time:</dt>
                <dd>
                  {saved.departureTime} – {saved.arrivalTime} (Asia/Dhaka)
                </dd>
              </div>
              <div className="flex gap-2">
                <dt className="font-medium">Fare:</dt>
                <dd>
                  BDT {savedFare?.toFixed(2)}
                  {savedFareMinor !== null
                    ? ` (${savedFareMinor} minor units)`
                    : null}
                </dd>
              </div>
            </dl>

            <Link
              href="/dashboard/trains"
              className="inline-flex h-9 items-center gap-2 border border-navy/25 bg-white px-3 text-sm font-medium text-navy transition-colors hover:border-navy/45 hover:bg-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
            >
              View all trains
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  )
}
