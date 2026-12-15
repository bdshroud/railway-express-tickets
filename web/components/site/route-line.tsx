import { formatDepartureDate } from "@/lib/train-search"
import { cn } from "@/lib/utils"

type RouteLineProps = {
  origin: string
  destination: string
  departureDate?: string
  animate?: boolean
  className?: string
}

export function RouteLine({
  origin,
  destination,
  departureDate,
  animate = false,
  className,
}: RouteLineProps) {
  const departure = departureDate
    ? formatDepartureDate(departureDate)
    : undefined

  return (
    <div id="route-preview" className={cn("min-w-0", className)}>
      <p className="sr-only">
        {`Journey from ${origin || "origin"} to ${
          destination || "destination"
        }${departure ? ` departing ${departure}` : "."}`}
      </p>
      <div aria-hidden="true" className="flex min-w-0 items-center gap-3">
        <span className="size-2.5 shrink-0 rounded-full border-2 border-navy bg-white" />
        <span className="max-w-32 truncate font-heading text-sm font-semibold text-navy">
          {origin || "Origin"}
        </span>
        <span className="relative h-px min-w-6 flex-1 bg-navy/25">
          {animate ? (
            <span className="route-travel absolute top-1/2 left-0 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue" />
          ) : null}
        </span>
        <span className="size-2.5 shrink-0 rounded-full bg-lime" />
        <span className="max-w-32 truncate font-heading text-sm font-semibold text-navy">
          {destination || "Destination"}
        </span>
      </div>
      <p className="mt-2 text-xs text-navy/70">
        {departure ? `Departs ${departure}` : "Choose a departure date"}
      </p>
    </div>
  )
}
