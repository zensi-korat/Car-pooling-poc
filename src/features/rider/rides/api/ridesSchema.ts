import { z } from 'zod'
import type { DateTextRange } from '@/components/DateRangeFilter'
import type { Place } from '@/features/shared/places/api/placesSchema'
import { rideSchema, rideStopSchema } from '@/features/shared/rides/api/rideSchema'

// A search result: a ride plus the stretch of it that matches the rider's search (fromStop → toStop), its
// per-seat price and free seats, and how far (straight line, km) those stops are from the rider's two places.
// Checked against a real response, e.g. pickupDistanceKm: 0.9.
export const searchRideSchema = rideSchema.extend({
  pickupDistanceKm: z.number(),
  dropDistanceKm: z.number(),
  fromStop: rideStopSchema,
  toStop: rideStopSchema,
  unitPrice: z.string(), // per-seat price of fromStop → toStop, decimal as text
  seatsFree: z.number(), // free on every leg of the stretch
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

// POST /api/rides/{id}/bookings body: the matched stretch from a search result. The server charges its own price;
// expectedPrice is only a check, so a price that changed since the search is a 409 instead of a surprise.
export type BookRideBody = {
  seats: number // 1-8
  fromStopId: string
  toStopId: string
  expectedPrice: string // the search result's unitPrice, sent as it came, e.g. "300"
}
