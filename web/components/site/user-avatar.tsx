import { UserRound } from "lucide-react"

import { cn } from "@/lib/utils"

function initials(name: string | null | undefined) {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) {
    return ""
  }

  const first = parts[0]?.[0] ?? ""
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : ""
  return `${first}${last}`.toUpperCase()
}

export function UserAvatar({
  name,
  image,
  className,
  tone = "dark",
}: {
  name?: string | null
  image?: string | null
  className?: string
  tone?: "dark" | "light"
}) {
  const label = initials(name)
  const light = tone === "light"

  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-9 shrink-0 place-items-center overflow-hidden rounded-full border",
        light
          ? "border-navy/15 bg-navy/5 text-navy"
          : "border-white/25 bg-white/10 text-white",
        className
      )}
    >
      {image ? (
        // Avatar URLs can point at any host, so the plain img element avoids
        // needing a next.config image allow-list.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" className="size-full object-cover" />
      ) : label ? (
        <span
          className={cn(
            "font-heading text-xs font-semibold tracking-wide",
            light ? "text-navy" : "text-white"
          )}
        >
          {label}
        </span>
      ) : (
        <UserRound
          className={cn("size-4", light ? "text-navy/50" : "text-white/70")}
        />
      )}
    </span>
  )
}
