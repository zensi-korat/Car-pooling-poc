import { z } from 'zod'

import { popularRouteDetailsMock, popularRoutesMock } from './popularRoutesMock'
import {
  popularRouteDetailSchema,
  popularRouteSchema,
  type PopularRoute,
  type PopularRouteDetail,
} from './popularRoutesSchema'

const popularRoutesSchema = z.array(popularRouteSchema)

// GET /api/public/routes → every published route, sorted by `order`, with its live numbers. Not built on the
// backend yet: until then this checks the mock with the same schema.
export async function listPopularRoutes(): Promise<PopularRoute[]> {
  return popularRoutesSchema.parse(popularRoutesMock)
}

// GET /api/public/routes/{slug} → one route with its next 5 rides. 404 unknown or unpublished slug → null here,
// so the page can show its not-found screen.
export async function getPopularRoute(slug: string): Promise<PopularRouteDetail | null> {
  const route = popularRouteDetailsMock.find((item) => item.slug === slug)
  return route ? popularRouteDetailSchema.parse(route) : null
}
