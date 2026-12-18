import { z } from 'zod'

const rideStopSchema = z.object({ position: z.number(), label: z.string() })

// One ride as the public endpoints send it (BACKEND-public-endpoints.md, section 1): first names only, no ids of
// people, no coordinates. Used by the ride search and the popular route pages.
export const publicRideSchema = z.object({
  id: z.string(),
  departureTime: z.string(),
  originLabel: z.string(),
  destLabel: z.string(),
  fromStop: rideStopSchema,
  toStop: rideStopSchema,
  pickupDistanceKm: z.number(),
  dropDistanceKm: z.number(),
  unitPrice: z.string(),
  seatsFree: z.number(),
  driverFirstName: z.string(),
})

export type PublicRide = z.infer<typeof publicRideSchema>
