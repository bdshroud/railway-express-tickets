"use client"

import { useState, type FormEvent, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeftRight, CalendarDays, Minus, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DEFAULT_TRAIN_SEARCH,
  trainSearchQuery,
  type TrainSearchCriteria,
} from "@/lib/train-search"
import { cn } from "@/lib/utils"

import { RouteLine } from "./route-line"

type TrainSearchFormProps = {
  initialCriteria?: TrainSearchCriteria
  onSearch?: (criteria: TrainSearchCriteria) => void
  className?: string
}

const fieldClasses =
  "mt-2 w-full border-0 bg-transparent p-0 font-heading text-lg font-semibold text-navy outline-none placeholder:font-sans placeholder:text-base placeholder:font-normal placeholder:text-navy/50"

function Field({
  id,
  label,
  children,
  className,
}: {
  id: string
  label: string
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "bg-white px-5 py-4 transition-colors focus-within:bg-cloud",
        className
      )}
    >
      <label htmlFor={id} className="block text-xs font-medium text-navy/70">
        {label}
      </label>
      {children}
    </div>
  )
}

export function TrainSearchForm({
  initialCriteria = DEFAULT_TRAIN_SEARCH,
  onSearch,
  className,
}: TrainSearchFormProps) {
  const router = useRouter()
  const [criteria, setCriteria] = useState<TrainSearchCriteria>(initialCriteria)
  const [submitted, setSubmitted] = useState<TrainSearchCriteria | null>(null)
  const [submissionId, setSubmissionId] = useState(0)

  function update<K extends keyof TrainSearchCriteria>(
    key: K,
    value: TrainSearchCriteria[K]
  ) {
    setCriteria((current) => ({ ...current, [key]: value }))
  }

  function swapStations() {
    setCriteria((current) => ({
      ...current,
      origin: current.destination,
      destination: current.origin,
    }))
  }

  function changePassengers(next: number) {
    update("passengers", Math.max(1, Math.trunc(next) || 1))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextCriteria: TrainSearchCriteria = {
      origin: criteria.origin.trim(),
      destination: criteria.destination.trim(),
      departureDate: criteria.departureDate,
      passengers: Math.max(1, Math.trunc(criteria.passengers) || 1),
    }

    setCriteria(nextCriteria)
    setSubmitted(nextCriteria)
    setSubmissionId((current) => current + 1)
    onSearch?.(nextCriteria)
    router.push(`/search?${trainSearchQuery(nextCriteria)}`)
  }

  const route = submitted ?? criteria

  return (
    <form
      id="search"
      onSubmit={handleSubmit}
      aria-labelledby="train-search-heading"
      className={cn("w-full", className)}
    >
      <div className="border border-navy/20 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-navy/10 bg-cream px-5 py-3">
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="size-2 bg-lime" />
            <h2
              id="train-search-heading"
              className="font-heading text-sm font-semibold text-navy"
            >
              Find your train
            </h2>
          </div>
          <p className="text-xs text-navy/70">
            Search as a guest. No sign-in needed.
          </p>
        </div>

        <div className="grid gap-px bg-navy/10 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:grid-cols-[minmax(0,1.1fr)_auto_minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,0.8fr)]">
          <Field id="origin" label="From station">
            <input
              id="origin"
              name="origin"
              type="text"
              autoComplete="off"
              placeholder="Where from?"
              value={criteria.origin}
              onChange={(event) => update("origin", event.target.value)}
              className={fieldClasses}
            />
          </Field>

          <div className="flex items-center justify-center bg-white px-4 py-2">
            <button
              type="button"
              onClick={swapStations}
              aria-label="Swap origin and destination stations"
              className="grid size-10 place-items-center border border-navy/20 text-navy transition-colors hover:border-blue hover:text-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
            >
              <ArrowLeftRight className="size-4" aria-hidden="true" />
            </button>
          </div>

          <Field id="destination" label="To station">
            <input
              id="destination"
              name="destination"
              type="text"
              autoComplete="off"
              placeholder="Where to?"
              value={criteria.destination}
              onChange={(event) => update("destination", event.target.value)}
              className={fieldClasses}
            />
          </Field>

          <Field id="departure-date" label="Departure date">
            <div className="relative">
              <input
                id="departure-date"
                name="departureDate"
                type="date"
                required
                value={criteria.departureDate}
                onChange={(event) =>
                  update("departureDate", event.target.value)
                }
                className={cn(fieldClasses, "pr-9 [color-scheme:light]")}
              />
              <CalendarDays
                className="pointer-events-none absolute top-1/2 right-0 size-4 -translate-y-1/2 text-navy/40"
                aria-hidden="true"
              />
            </div>
          </Field>

          <Field id="passengers" label="Passengers">
            <div className="mt-1 flex items-center gap-2">
              <button
                type="button"
                onClick={() => changePassengers(criteria.passengers - 1)}
                disabled={criteria.passengers <= 1}
                aria-label="Remove one passenger"
                className="grid size-8 shrink-0 place-items-center border border-navy/20 text-navy transition-colors hover:border-blue hover:text-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue disabled:pointer-events-none disabled:opacity-40"
              >
                <Minus className="size-3.5" aria-hidden="true" />
              </button>
              <input
                id="passengers"
                name="passengers"
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                value={criteria.passengers}
                onChange={(event) =>
                  changePassengers(Number.parseInt(event.target.value, 10))
                }
                className={cn(
                  fieldClasses,
                  "mt-0 w-12 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                )}
              />
              <button
                type="button"
                onClick={() => changePassengers(criteria.passengers + 1)}
                aria-label="Add one passenger"
                className="grid size-8 shrink-0 place-items-center border border-navy/20 text-navy transition-colors hover:border-blue hover:text-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
              >
                <Plus className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          </Field>
        </div>

        <div className="flex flex-col gap-5 border-t border-navy/10 bg-white p-5 lg:flex-row lg:items-center lg:justify-between">
          <RouteLine
            key={submissionId}
            origin={route.origin}
            destination={route.destination}
            departureDate={route.departureDate}
            animate={submitted !== null}
            className="flex-1"
          />
          <Button
            type="submit"
            className="h-12 w-full shrink-0 rounded-[2px] bg-blue px-7 text-sm font-semibold text-white hover:bg-blue/90 focus-visible:ring-lime lg:w-auto"
          >
            Search trains
          </Button>
        </div>

        <p className="sr-only" role="status" aria-live="polite">
          {submitted
            ? `Search set from ${submitted.origin} to ${submitted.destination} for ${submitted.passengers} passenger${
                submitted.passengers === 1 ? "" : "s"
              }.`
            : ""}
        </p>
      </div>
    </form>
  )
}
