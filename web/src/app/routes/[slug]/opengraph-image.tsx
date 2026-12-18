import { getPopularRoute } from '@/features/popular-routes/api/popularRoutesApi'
import { SHARE_IMAGE_SIZE, shareImage } from '@/lib/shareImage'

// Each route page gets its own share picture ("Ahmedabad to Vadodara"), built for the same slugs as the page.
export const size = SHARE_IMAGE_SIZE
export const contentType = 'image/png'
export const alt = 'A popular car-pool route on Pool'

export default async function RouteOpengraphImage({ params }: Readonly<{ params: Promise<{ slug: string }> }>) {
  const route = await getPopularRoute((await params).slug)
  return shareImage({
    eyebrow: 'Popular route',
    title: route ? `${route.fromLabel} to ${route.toLabel}` : 'Popular routes',
    text: route && route.upcomingRides > 0 ? `${route.upcomingRides} upcoming rides on Pool` : 'Find a ride on Pool',
  })
}
