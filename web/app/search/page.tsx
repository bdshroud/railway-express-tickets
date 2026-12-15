import type { Metadata } from "next"

import { Navbar } from "@/components/site/navbar"
import { TrainResults } from "@/components/site/train-results"
import { TrainSearchForm } from "@/components/site/train-search-form"
import { loadTrains } from "@/lib/train-data"
import { readTrainSearchParams, trainSearchQuery } from "@/lib/train-search"

export const metadata: Metadata = {
  title: "Search trains",
}

// Train data must reflect the current API state on every search.
export const dynamic = "force-dynamic"

type SearchPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const criteria = readTrainSearchParams(await searchParams)
  const searchQuery = trainSearchQuery(criteria)
  const { trains, error } = await loadTrains(criteria)

  return (
    <>
      <Navbar />
      <main id="main-content" className="min-h-[calc(100vh-4.5rem)] bg-cream">
        <div className="mx-auto max-w-6xl px-5 pt-10 md:px-8 md:pt-14">
          <TrainSearchForm key={searchQuery} initialCriteria={criteria} />

          <TrainResults
            trains={trains}
            error={error}
            searchQuery={searchQuery}
          />
        </div>
      </main>
    </>
  )
}
