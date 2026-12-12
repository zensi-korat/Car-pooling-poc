import { z } from 'zod'

export const bookingStatusSchema = z.enum(['CONFIRMED', 'CANCELLED'])
export type BookingStatus = z.infer<typeof bookingStatusSchema>

// The Booking schema. Checked against GET /api/rides/{id}/bookings, which has no
// rideId (Swagger lists one): check the rider's endpoints before adding fields only they send.
export const bookingSchema = z.object({
  id: z.string(),
  status: bookingStatusSchema,
  seats: z.number(), // 1-8
  unitPrice: z.string(), // per-seat price, decimal as text, e.g. "1350"
  price: z.string(), // unitPrice × seats, fixed when booked
  fromLabel: z.string(), // the booked stretch: pickup stop…
  toLabel: z.string(), // …and drop stop
  createdAt: z.string(),
})
export type Booking = z.infer<typeof bookingSchema>
