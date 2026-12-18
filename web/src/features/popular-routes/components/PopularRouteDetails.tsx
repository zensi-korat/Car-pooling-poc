import { CalendarDays, IndianRupee } from 'lucide-react'
import { notFound } from 'next/navigation'

import { PageHero } from '@/components/PageHero'
import { formatPrice } from '@/features/shared/rides/rides'

import { getPopularRoute, listPopularRoutes } from '../api/popularRoutesApi'
import { OtherRoutes } from './OtherRoutes'
import { RouteRides } from './RouteRides'

type PopularRouteDetailsProps = Readonly<{ params: Promise<{ slug: string }> }>

// Everything on the page that depends on the URL. The page renders it inside <Suspense>, so the rest of the page
// is one shell that every route link can prefetch and share.
export async function PopularRouteDetails({ params }: PopularRouteDetailsProps) {
  const { slug } = await params
  const [route, routes] = await Promise.all([getPopularRoute(slug), listPopularRoutes()])
  if (!route) notFound()

  return (
    <>
      <PageHero
        eyebrow="Popular route"
        title={`${route.fromLabel} to ${route.toLabel}`}
        text={`Share the drive from ${route.fromLabel} to ${route.toLabel} with people already going your way.`}
      >
        <span className="flex items-center gap-2 rounded-full bg-background/10 px-4 py-2 font-medium">
          <CalendarDays className="size-4 text-primary" />
          {route.upcomingRides > 0 ? `${route.upcomingRides} upcoming rides` : 'No rides right now'}
        </span>
        {route.lowestPrice && (
          <span className="flex items-center gap-2 rounded-full bg-background/10 px-4 py-2 font-medium">
            <IndianRupee className="size-4 text-primary" />
            From {formatPrice(route.lowestPrice)} a seat
          </span>
        )}
      </PageHero>
      <RouteRides route={route} />
      <OtherRoutes routes={routes.filter((item) => item.slug !== slug)} />
    </>
  )
}
