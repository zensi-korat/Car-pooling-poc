import { z } from 'zod'
import { bookingSchema } from '@/features/shared/bookings/api/bookingSchema'
import type { Place } from '@/features/shared/places/api/placesSchema'
import type { RidePrice } from '@/features/shared/rides/api/rideSchema'
import { pricePairs } from '../rides'

// A booking as the ride's driver sees it. The phone is sent only while the booking is CONFIRMED.
export const rideBookingSchema = bookingSchema.extend({
  riderName: z.string(),
  riderContact: z.object({ name: z.string(), phone: z.string() }).nullish(),
  cancelledAt: z.string().nullable(),
})
export type RideBooking = z.infer<typeof rideBookingSchema>

const MONEY = /^\d+(\.\d{1,2})?$/
// Zod skips an object refine once any field has failed; these run anyway, so the driver sees every error at once.
// For that, the place checks are `.refine`s: a failed `z.custom(check)` stops every later check.
const ALWAYS = { when: () => true }
const place = (message: string) => z.custom<Place | null>().refine((value): boolean => value !== null, message)

// The ride form (post and edit). The server checks everything again (and knows the allowed fare range for the route).
// Without stopovers the total fare is the price. With them, every stop pair needs its own price (keys "0-1", "1-3"…),
// and the server takes the full trip's fare from the grid.
export const rideFormSchema = z
  .object({
    origin: place('Choose where the ride starts'),
    destination: place('Choose where the ride ends'),
    departureTime: z
      .string()
      .min(1, 'Choose when you leave')
      .refine((time) => new Date(time) > new Date(), 'Pick a time in the future'),
    estimatedCost: z.string().trim(),
    vehicleId: z.string().min(1, 'Choose a vehicle'),
    stopovers: z.array(place('Choose a stop')).max(3, 'Add up to 3 stops'),
    prices: z.record(z.string(), z.string().trim()),
  })
  // Compared by coordinates: a ride loaded for editing has no LocationIQ id.
  .refine(
    ({ origin, destination }) =>
      !origin || !destination || origin.lat !== destination.lat || origin.lng !== destination.lng,
    {
      message: 'Pick a different place than the start',
      path: ['destination'],
    },
  )
  .refine(({ stopovers, estimatedCost }) => stopovers.length > 0 || MONEY.test(estimatedCost), {
    message: 'Enter the total fare, like 1200 or 1200.50',
    path: ['estimatedCost'],
    ...ALWAYS,
  })
  .refine(
    ({ stopovers, prices }) =>
      stopovers.length === 0 || pricePairs(stopovers.length + 2).every(({ key }) => MONEY.test(prices[key] ?? '')),
    { message: 'Enter a price for every pair, like 350 or 350.50', path: ['prices'], ...ALWAYS },
  )
export type RideFormValues = z.infer<typeof rideFormSchema>

// POST /api/rides and PATCH /api/rides/{id} body. totalSeats is left out: the server takes it from the vehicle.
// Without stopovers: estimatedCost. With stopovers (in-between stops only, max 3): prices for every stop pair instead.
export type RideBody = {
  originLabel: string
  originLat: number
  originLng: number
  destLabel: string
  destLat: number
  destLng: number
  departureTime: string // ISO date-time
  estimatedCost?: string // decimal as text, e.g. "1200.00"
  vehicleId: string
  prices?: RidePrice[]
  stopovers?: { label: string; lat: number; lng: number }[]
}
