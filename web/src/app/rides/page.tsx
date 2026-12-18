import type { Metadata } from 'next'
import { Suspense } from 'react'

import { CallToAction } from '@/components/CallToAction'
import { PageHero } from '@/components/PageHero'
import { RideResults } from '@/features/ride-search/components/RideResults'
import { RideResultsSkeleton } from '@/features/ride-search/components/RideResultsSkeleton'

export const metadata: Metadata = {
  title: 'Find a ride',
  description: 'Search car-pool rides between Indian cities. Log in to book a seat.',
  // Result pages change all the time and differ per URL: keep them out of search engines.
  robots: { index: false, follow: true },
}

export default function RidesPage({ searchParams }: PageProps<'/rides'>) {
  return (
    <main className="flex flex-1 flex-col">
      <PageHero
        eyebrow="Find a ride"
        title="Where are you going?"
        text="See who’s already driving your way. Logging in is only needed to book."
      />
      <Suspense fallback={<RideResultsSkeleton />}>
        <RideResults searchParams={searchParams} />
      </Suspense>
      <CallToAction />
    </main>
  )
}
