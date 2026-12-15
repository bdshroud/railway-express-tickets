import Image from "next/image"

import { TrainSearchForm } from "./train-search-form"

export function Hero() {
  return (
    <section
      className="overflow-hidden bg-navy text-white"
      aria-labelledby="hero-heading"
    >
      <div className="mx-auto max-w-6xl px-5 pt-12 md:px-8 md:pt-16">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] lg:items-stretch lg:gap-14">
          <div className="flex flex-col justify-between gap-10 lg:py-8">
            <div>
              <h1
                id="hero-heading"
                className="hero-rise font-heading text-[clamp(2.75rem,6vw,4.75rem)] leading-[0.95] font-semibold tracking-[-0.05em]"
              >
                Your Journey,
                <br />
                Simplified.
              </h1>
              <p
                className="hero-rise mt-6 max-w-lg text-lg leading-8 text-white/70 md:text-xl"
                style={{ animationDelay: "120ms" }}
              >
                Find trains, explore routes, and book your next journey with ease.
              </p>
            </div>

            <div
              className="hero-rise flex items-center gap-4 border-t border-white/15 pt-6"
              style={{ animationDelay: "220ms" }}
            >
              <span
                aria-hidden="true"
                className="grid size-9 shrink-0 place-items-center border border-lime/50"
              >
                <span className="size-2 bg-lime" />
              </span>
              <p className="max-w-xs text-sm leading-6 text-white/70">
                Departure times in Bangladesh time. Fares in BDT.
              </p>
            </div>
          </div>

          <div
            className="hero-image relative min-h-[300px] overflow-hidden border border-white/15 bg-navy md:min-h-[420px] lg:min-h-[520px]"
            style={{ animationDelay: "160ms" }}
          >
            {/* Photo: Pexels 38247835 — Bangladesh Railway train at a station. */}
            <Image
              src="/hero-train.jpg"
              alt="A Bangladesh Railway train waiting at a station platform"
              fill
              sizes="(max-width: 1024px) 100vw, 48vw"
              className="object-cover object-center"
              fetchPriority="high"
            />
            <div className="absolute inset-x-0 bottom-0 border-t border-white/15 bg-navy px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                <div className="flex items-center gap-3">
                  <span className="font-heading text-sm font-semibold tracking-[0.12em]">
                    DAC
                  </span>
                  <span aria-hidden="true" className="flex items-center gap-2">
                    <span className="size-2 rounded-full border border-lime" />
                    <span className="h-px w-10 bg-lime/60" />
                    <span className="size-2 rounded-full bg-lime" />
                  </span>
                  <span className="font-heading text-sm font-semibold tracking-[0.12em]">
                    CTG
                  </span>
                </div>
                <p className="text-xs text-white/70">Dhaka to Chattogram</p>
              </div>
            </div>
          </div>
        </div>

        <TrainSearchForm className="hero-form mt-10 md:mt-14" />
      </div>
    </section>
  )
}
