import { z } from 'zod'

import { publicRideSchema } from '@/features/shared/rides/api/publicRideSchema'

// At most 5 rides, plus how many matched in all ("5 of 23, log in to see all").
export const rideSearchResultSchema = z.object({
  total: z.number(),
  items: z.array(publicRideSchema),
})

export type RideSearchResult = z.infer<typeof rideSearchResultSchema>

export type SearchRidesParams = Readonly<{
  originLat: number
  originLng: number
  destLat: number
  destLng: number
  earliestDeparture?: string
  latestDeparture?: string
  seats?: number
}>
