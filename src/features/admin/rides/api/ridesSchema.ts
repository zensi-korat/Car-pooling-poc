import { z } from 'zod'
import { bookingSchema } from '@/features/shared/bookings/api/bookingSchema'
import { rideSchema, type RideStatus } from '@/features/shared/rides/api/rideSchema'

// The admin list adds the driver and how many CONFIRMED bookings the ride has (0 when none).
export const adminRideSchema = rideSchema.extend({
  driver: z.object({ id: z.string(), name: z.string(), email: z.string() }),
  bookedCount: z.number(),
})
export type AdminRide = z.infer<typeof adminRideSchema>

// Query parameters of GET /api/admin/rides. Same paging as users. Dates filter on departure time.
export type ListRidesParams = {
  page?: number
  pageSize?: number
  status?: RideStatus
  q?: string // case-insensitive match on origin/destination label or driver name/email
  departureFrom?: string // YYYY-MM-DD (IST), inclusive
  departureTo?: string // YYYY-MM-DD (IST), inclusive
}

export type RideFilters = Omit<ListRidesParams, 'page' | 'pageSize'>

// A booking as the admin sees it (GET /api/admin/rides/{id}/bookings): the rider's full contact for every
// booking, cancelled ones too. From Swagger; check a real response when a ride with bookings is at hand.
export const adminRideBookingSchema = bookingSchema.extend({
  rider: z.object({ id: z.string(), name: z.string(), email: z.string(), phone: z.string() }),
  cancelledAt: z.string().nullable(),
})
export type AdminRideBooking = z.infer<typeof adminRideBookingSchema>

// One leg of the route (a stop to the next one) and its seats. From Swagger; check a real response.
export const rideLegSchema = z.object({
  fromLabel: z.string(),
  toLabel: z.string(),
  seatsBooked: z.number(),
  seatsFree: z.number(),
})
export type RideLeg = z.infer<typeof rideLegSchema>

// GET /api/admin/rides/{id}: the ride with its driver's phone, seats per leg and every booking.
// It also sends stops, prices and auditLog; the drawer doesn't show them yet, so they're left out.
export const adminRideDetailSchema = rideSchema.extend({
  driver: z.object({ id: z.string(), name: z.string(), email: z.string(), phone: z.string() }),
  bookedSeats: z.number(), // seats held by CONFIRMED bookings
  legs: z.array(rideLegSchema), // in driving order
  bookings: z.array(adminRideBookingSchema), // confirmed and cancelled, oldest first
})
export type AdminRideDetail = z.infer<typeof adminRideDetailSchema>
