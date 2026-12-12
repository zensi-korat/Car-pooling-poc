import { z } from 'zod'
import { bookingSchema, type Booking } from '@/features/shared/bookings/api/bookingSchema'
import { api } from '@/services/api'
import { searchRideSchema, type BookRideBody, type SearchRide, type SearchRidesParams } from './ridesSchema'

const searchRidesSchema = z.array(searchRideSchema)

// GET /api/rides/search → SCHEDULED rides on the route with at least `seats` free seats, not yet departed,
// nearest first (pickup + drop distance, then departure time), at most 100, a plain array. The server widens
// its radius 10 → 25 → 50 → 100 km until it finds 5 rides. No vehicle or driver details.
// 400 bad query (seats outside 1-8, places outside India), 429 after 60 searches a minute.
export function searchRides(params: SearchRidesParams, signal?: AbortSignal): Promise<SearchRide[]> {
  return api('/api/rides/search', { params, signal, schema: searchRidesSchema })
}

// POST /api/rides/{id}/bookings → the CONFIRMED booking for `seats` seats on fromStop → toStop. Race-safe: when two
// riders want the last seat of a stretch, one wins. 400 bad body (seats outside 1-8, drop not after pickup),
// 409 not enough seats on the stretch, a stop no longer on the ride, price changed, already booked this ride,
// ride not open or departed. 429 after 10 tries a minute.
export function bookRide(rideId: string, body: BookRideBody): Promise<Booking> {
  return api(`/api/rides/${rideId}/bookings`, { method: 'POST', body, schema: bookingSchema })
}
