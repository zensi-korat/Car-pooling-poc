import { z } from 'zod'
import { api, pageSchema, type Page } from '@/services/api'
import {
  adminRideBookingSchema,
  adminRideSchema,
  type AdminRide,
  type AdminRideBooking,
  type ListRidesParams,
} from './ridesSchema'

const ridesPageSchema = pageSchema(adminRideSchema)
const rideBookingsSchema = z.array(adminRideBookingSchema)

// GET /api/admin/rides?page=1&status=SCHEDULED&departureFrom=2026-11-01 → one page of rides, newest first.
// 400 invalid filter (unknown status, bad dates, pageSize over 200), 403 not an admin.
export function listRides(params: ListRidesParams, signal?: AbortSignal): Promise<Page<AdminRide>> {
  return api('/api/admin/rides', { params, signal, schema: ridesPageSchema })
}

// GET /api/admin/rides/{id}/bookings → every booking on the ride, confirmed and cancelled, oldest first
// (a plain array, not paginated). 403 not an admin, 404 no ride with that id.
export function listRideBookings(rideId: string, signal?: AbortSignal): Promise<AdminRideBooking[]> {
  return api(`/api/admin/rides/${rideId}/bookings`, { signal, schema: rideBookingsSchema })
}
