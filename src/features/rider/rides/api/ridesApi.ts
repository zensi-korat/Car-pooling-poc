import { z } from 'zod'
import { bookingSchema, type Booking } from '@/features/shared/bookings/api/bookingSchema'
import { api } from '@/services/api'
import { searchRideSchema, type SearchRide, type SearchRidesParams } from './ridesSchema'

const searchRidesSchema = z.array(searchRideSchema)

// GET /api/rides/search → SCHEDULED rides on the route with at least `seats` free seats, not yet departed,
// nearest first (pickup + drop distance, then departure time), at most 100, a plain array. The server widens
// its radius 10 → 25 → 50 → 100 km until it finds 5 rides. No vehicle or driver details.
// 400 bad query (seats outside 1-8, places outside India), 429 after 60 searches a minute.
export function searchRides(params: SearchRidesParams, signal?: AbortSignal): Promise<SearchRide[]> {
  return api('/api/rides/search', { params, signal, schema: searchRidesSchema })
}

// POST /api/rides/{id}/bookings (no body) → the CONFIRMED booking. Race-safe: when two riders want the last seat,
// one wins and the other gets 409 (no seats left, ride not open, or already departed). 429 after 10 tries a minute.
export function bookSeat(rideId: string): Promise<Booking> {
  return api(`/api/rides/${rideId}/bookings`, { method: 'POST', schema: bookingSchema })
}
