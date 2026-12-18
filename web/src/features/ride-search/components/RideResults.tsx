import { MapPinned } from 'lucide-react'

import { readRideSearch } from '../rideSearch'
import { RideMatches } from './RideMatches'
import { RideSearchForm } from './RideSearchForm'

type SearchParams = Record<string, string | string[] | undefined>

// Everything on /rides that depends on the URL. The page renders it inside <Suspense> (shared shell, see Step 7).
export async function RideResults({ searchParams }: Readonly<{ searchParams: Promise<SearchParams> }>) {
  const search = readRideSearch(await searchParams)
  const { from, to } = search

  return (
    <section className="relative mx-auto -mt-12 flex w-full max-w-6xl flex-col gap-16 px-4 pb-24">
      <RideSearchForm defaults={search} />
      {from && to && from !== to ? (
        <RideMatches search={{ ...search, from, to }} />
      ) : (
        <div className="flex flex-col items-center gap-4 py-12 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <MapPinned className="size-6" />
          </span>
          <h2 className="text-2xl font-semibold">
            {from && from === to ? 'Pick two different places' : 'Choose where you start and where you’re going'}
          </h2>
          <p className="max-w-md text-muted-foreground">
            We’ll show the next rides between them. Logging in is only needed to book.
          </p>
        </div>
      )}
    </section>
  )
}
