import type { Metadata } from 'next'
import { Suspense } from 'react'

import { CallToAction } from '@/components/CallToAction'
import { getPopularRoute, listPopularRoutes } from '@/features/popular-routes/api/popularRoutesApi'
import { PopularRouteDetails } from '@/features/popular-routes/components/PopularRouteDetails'
import { PopularRouteSkeleton } from '@/features/popular-routes/components/PopularRouteSkeleton'

// Build one page per route ahead of time. A slug not in this list is rendered on its first visit.
export async function generateStaticParams() {
  return (await listPopularRoutes()).map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }: PageProps<'/routes/[slug]'>): Promise<Metadata> {
  const route = await getPopularRoute((await params).slug)
  if (!route) return {}
  return {
    title: `${route.fromLabel} to ${route.toLabel} rides`,
    description: `Car-pool from ${route.fromLabel} to ${route.toLabel}. Book a seat with a verified driver and pay only for your stretch.`,
  }
}

// params is passed on without await: reading it here would tie the whole page to one URL (no shared prefetch).
export default function PopularRoutePage({ params }: PageProps<'/routes/[slug]'>) {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={<PopularRouteSkeleton />}>
        <PopularRouteDetails params={params} />
      </Suspense>
      <CallToAction />
    </main>
  )
}
