import { api, fetchAllPages, pageSchema } from '@/services/api'
import { riderBookingSchema, type RiderBooking } from './bookingsSchema'

const bookingsPageSchema = pageSchema(riderBookingSchema)

// GET /api/bookings/mine?page=1&pageSize=50 → one page of the rider's bookings, any status, newest first.
// 400 invalid page/pageSize (max 50).
// My Bookings shows the whole list (no pager), so we fetch all pages.
export function listMyBookings(signal?: AbortSignal): Promise<RiderBooking[]> {
  return fetchAllPages((page) =>
    api('/api/bookings/mine', { params: { page, pageSize: 50 }, signal, schema: bookingsPageSchema }),
  )
}
