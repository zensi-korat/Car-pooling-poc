import { z } from 'zod'
import type { DateTextRange } from '@/components/DateRangeFilter'
import type { Place } from '@/features/shared/places/api/placesSchema'
import { rideSchema } from '@/features/shared/rides/api/rideSchema'

// A search result: a ride plus how far (straight line, km) its start and end are from the rider's two places.
// Checked against a real response, e.g. pickupDistanceKm: 0.9.
export const searchRideSchema = rideSchema.extend({
  pickupDistanceKm: z.number(),
  dropDistanceKm: z.number(),
})
export type SearchRide = z.infer<typeof searchRideSchema>

// The "Free seats" choices: at least 1…8 free seats (the server's range). Text, because a Select's value is text.
export const SEAT_OPTIONS = ['1', '2', '3', '4', '5', '6', '7', '8']

// The Find a ride form. Dates are optional: without them the server returns every upcoming ride on the route.
export const searchFormSchema = z
  .object({
    origin: z.custom<Place | null>((place) => place !== null, 'Choose where you start'),
    destination: z.custom<Place | null>((place) => place !== null, 'Choose where you are going'),
    dates: z.custom<DateTextRange>(),
    seats: z.string(),
  })
  .refine(
    ({ origin, destination }) =>
      !origin || !destination || origin.lat !== destination.lat || origin.lng !== destination.lng,
    { message: 'Pick a different place than the start', path: ['destination'] },
  )
export type SearchFormValues = z.infer<typeof searchFormSchema>

// GET /api/rides/search query params. The server picks the search radius itself.
export type SearchRidesParams = {
  originLat: number
  originLng: number
  destLat: number
  destLng: number
  earliestDeparture?: string // ISO date-time
  latestDeparture?: string // ISO date-time
  seats?: number // at least this many free seats, 1-8; left out = 1 (the server's default)
}
