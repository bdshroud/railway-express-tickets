import Link from "next/link"
import { ArrowLeft, TrainFront } from "lucide-react"

type AuthShellProps = {
  title: string
  description: string
  aside?: React.ReactNode
  note?: React.ReactNode
  children: React.ReactNode
}

export function AuthShell({
  title,
  description,
  aside,
  note,
  children,
}: AuthShellProps) {
  return (
    <main className="relative min-h-svh overflow-hidden bg-navy text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-28 h-px bg-white/10"
      >
        <span className="absolute top-1/2 left-[8%] size-1.5 -translate-y-1/2 rounded-full bg-lime/60" />
        <span className="absolute top-1/2 left-[46%] size-1.5 -translate-y-1/2 rounded-full bg-white/25" />
        <span className="absolute top-1/2 right-[12%] size-1.5 -translate-y-1/2 rounded-full bg-white/25" />
      </div>

      <header className="relative mx-auto flex max-w-6xl items-center justify-between gap-6 px-5 py-6 md:px-8">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-3 rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime"
        >
          <span className="relative grid size-9 shrink-0 place-items-center rounded-[2px] bg-white text-navy">
            <TrainFront className="size-5" strokeWidth={2} aria-hidden="true" />
            <span
              aria-hidden="true"
              className="absolute -right-1 -bottom-1 size-2 bg-lime"
            />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-heading text-lg leading-tight font-bold tracking-tight">
              Railway Express
            </span>
            <span className="block truncate text-xs text-white/60">
              Train tickets in Bangladesh
            </span>
          </span>
        </Link>

        <Link
          href="/"
          className="flex items-center gap-2 text-sm font-medium text-white/70 transition-colors hover:text-white focus-visible:rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to home
        </Link>
      </header>

      <div className="relative mx-auto max-w-6xl px-5 pb-14 md:px-8">
        <div className="relative border border-white/20 bg-white shadow-[0_36px_90px_-30px_rgba(0,0,0,0.75)]">
          <span
            aria-hidden="true"
            className="absolute inset-x-0 top-0 z-10 h-1 bg-lime"
          />
          <span
            aria-hidden="true"
            className="absolute top-0 left-[55%] hidden size-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-navy lg:block"
          />
          <span
            aria-hidden="true"
            className="absolute bottom-0 left-[55%] hidden size-5 -translate-x-1/2 translate-y-1/2 rounded-full bg-navy lg:block"
          />

          <div className="grid lg:grid-cols-[55%_45%]">
            <section className="relative bg-cream px-6 pt-9 pb-8 text-navy sm:px-10 sm:pt-11 sm:pb-10 lg:flex lg:flex-col lg:justify-between lg:py-12">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/15 pb-4">
                  <span className="flex items-center gap-2 font-heading text-sm font-semibold">
                    <TrainFront
                      className="size-4 text-blue"
                      aria-hidden="true"
                    />
                    Railway Express
                  </span>
                  <span className="text-xs text-navy/65">Passenger pass</span>
                </div>

                <h1 className="mt-8 max-w-md font-heading text-[clamp(2.5rem,4.2vw,3.9rem)] leading-[0.98] font-semibold tracking-[-0.045em]">
                  {title}
                </h1>
                <p className="mt-5 max-w-md text-base leading-7 text-navy/65">
                  {description}
                </p>
              </div>

              {aside ?? <DefaultAside />}
            </section>

            <section className="border-t border-dashed border-navy/25 px-6 py-8 text-navy sm:px-10 sm:py-10 lg:border-t-0 lg:border-l lg:border-dashed lg:py-12">
              {children}
            </section>
          </div>
        </div>

        <p className="mt-5 text-center text-xs text-white/60">
          {note ?? (
            <>
              Staff roles are assigned by an administrator. Signing up always
              creates a passenger account.
            </>
          )}
        </p>
      </div>
    </main>
  )
}

function DefaultAside() {
  return (
    <div className="mt-9 hidden border-t border-navy/15 pt-5 sm:block">
      <p className="text-xs text-navy/65">What changes with an account</p>
      <div className="mt-4 flex items-center gap-3">
        <div className="shrink-0">
          <p className="font-heading text-sm font-semibold text-navy/65">
            Guest
          </p>
          <p className="mt-0.5 text-xs text-navy/65">Search only</p>
        </div>
        <div aria-hidden="true" className="relative h-px flex-1 bg-navy/20">
          <span className="absolute top-1/2 left-0 size-2 -translate-y-1/2 rounded-full border border-navy/25 bg-cream" />
          <TrainFront className="absolute top-1/2 left-1/2 size-4 -translate-x-1/2 -translate-y-1/2 bg-cream px-0.5 text-blue" />
          <span className="absolute top-1/2 right-0 size-2.5 -translate-y-1/2 rounded-full bg-lime" />
        </div>
        <div className="shrink-0 text-right">
          <p className="font-heading text-sm font-semibold">Passenger</p>
          <p className="mt-0.5 text-xs text-navy/65">Book seats</p>
        </div>
      </div>

      <dl className="mt-7 grid grid-cols-3 gap-4 border-t border-navy/15 pt-5">
        <div>
          <dt className="text-xs text-navy/65">Role</dt>
          <dd className="mt-1 text-sm font-medium">Passenger</dd>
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
