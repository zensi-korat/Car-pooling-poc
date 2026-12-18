import { z } from 'zod'

import { publicRideSchema } from '@/features/shared/rides/api/publicRideSchema'

export const popularRouteSchema = z.object({
  slug: z.string(),
  fromLabel: z.string(),
  toLabel: z.string(),
  upcomingRides: z.number(),
  lowestPrice: z.string().nullable(),
})

export const popularRouteDetailSchema = popularRouteSchema.extend({ rides: z.array(publicRideSchema) })

export type PopularRoute = z.infer<typeof popularRouteSchema>
export type PopularRouteDetail = z.infer<typeof popularRouteDetailSchema>
