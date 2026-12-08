import { z } from 'zod'
import { rideSchema, type Ride } from '@/features/shared/rides/api/rideSchema'
import { api, fetchAllPages, pageSchema } from '@/services/api'
import { rideBookingSchema, type RideBody, type RideBooking } from './ridesSchema'

const ridesPageSchema = pageSchema(rideSchema)
const rideBookingsSchema = z.array(rideBookingSchema)

// GET /api/rides/mine?page=1&pageSize=50 → one page of the driver's rides, any status, newest first.
// 400 invalid page/pageSize (max 50), 403 not a driver.
// The tabs and their counts need every ride and the server can't filter by status, so we fetch all pages.
export function listMyRides(signal?: AbortSignal): Promise<Ride[]> {
  return fetchAllPages((page) =>
    api('/api/rides/mine', { params: { page, pageSize: 50 }, signal, schema: ridesPageSchema }),
  )
}

// PATCH /api/rides/{id}/cancel → the cancelled ride. Its confirmed bookings are cancelled too.
// 409 already cancelled/completed, or it's already the day of departure (IST).
export function cancelRide(id: string): Promise<Ride> {
  return api(`/api/rides/${id}/cancel`, { method: 'PATCH', schema: rideSchema })
}

// PATCH /api/rides/{id}/complete → the completed ride, locked for good. 409 not departed yet, or already closed.
export function completeRide(id: string): Promise<Ride> {
  return api(`/api/rides/${id}/complete`, { method: 'PATCH', schema: rideSchema })
}

// GET /api/rides/{id}/bookings → every booking on the driver's own ride, cancelled ones included.
export function listRideBookings(id: string, signal?: AbortSignal): Promise<RideBooking[]> {
  return api(`/api/rides/${id}/bookings`, { signal, schema: rideBookingsSchema })
}

// POST /api/rides → the new SCHEDULED ride. 400 past time or a fare outside the route's range (the message
// names the range), 409 vehicle not approved, 429 too many writes (20 a minute).
export function createRide(body: RideBody): Promise<Ride> {
  return api('/api/rides', { method: 'POST', body, schema: rideSchema })
}

// PATCH /api/rides/{id} → the updated ride (same body as POST; seats reset to the vehicle's capacity).
// 409 the ride is no longer SCHEDULED or has a confirmed booking; otherwise the same errors as POST.
export function updateRide(id: string, body: RideBody): Promise<Ride> {
  return api(`/api/rides/${id}`, { method: 'PATCH', body, schema: rideSchema })
}
