import { api, pageSchema, type Page } from '@/services/api'
import {
  adminRideDetailSchema,
  adminRideSchema,
  type AdminRide,
  type AdminRideDetail,
  type ListRidesParams,
} from './ridesSchema'

const ridesPageSchema = pageSchema(adminRideSchema)

// GET /api/admin/rides?page=1&status=SCHEDULED&departureFrom=2026-11-01 → one page of rides, newest first.
// 400 invalid filter (unknown status, bad dates, pageSize over 200), 403 not an admin.
export function listRides(params: ListRidesParams, signal?: AbortSignal): Promise<Page<AdminRide>> {
  return api('/api/admin/rides', { params, signal, schema: ridesPageSchema })
}

// GET /api/admin/rides/{id} → one ride with its driver, seats per leg and every booking (confirmed and cancelled).
// 400 id is not a UUID, 403 not an admin, 404 no ride with that id.
export function getRide(rideId: string, signal?: AbortSignal): Promise<AdminRideDetail> {
  return api(`/api/admin/rides/${rideId}`, { signal, schema: adminRideDetailSchema })
}
