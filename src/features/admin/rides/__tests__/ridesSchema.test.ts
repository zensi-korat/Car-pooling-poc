import { describe, expect, it } from 'vitest'
import { adminRideBookingSchema, adminRideDetailSchema, adminRideSchema } from '../api/ridesSchema'

// One ride from a real GET /api/admin/rides response (an old ride: its vehicle snapshot is null).
const realRide = {
  id: '3a71aab1-f8ca-41ce-b789-567ecc8a73c7',
  driverId: '90bb4a61-5043-4560-abb9-0993f74acd9b',
  originLat: 23.0225,
  originLng: 72.5714,
  destLat: 21.1702,
  destLng: 72.8311,
  originLabel: 'Ahmedabad',
  destLabel: 'Surat',
  departureTime: '2026-11-14T01:30:00.000Z', // 14 Nov, 7:00 am IST
  totalSeats: 3,
  seatsAvailable: 1,
  estimatedCost: '500',
  status: 'COMPLETED',
  createdAt: '2026-11-09T01:30:00.000Z',
  driver: { id: '90bb4a61-5043-4560-abb9-0993f74acd9b', name: 'Dara Driver', email: 'dara.driver@example.com' },
  vehicle: null,
  bookedCount: 2,
}

// A booking shaped like Swagger's example for GET /api/admin/rides/{id}/bookings.
const booking = {
  id: 'b1',
  status: 'CANCELLED',
  seats: 2,
  unitPrice: '250',
  price: '500',
  fromLabel: 'Ahmedabad',
  toLabel: 'Surat',
  createdAt: '2026-11-10T04:30:00.000Z', // 10 Nov, 10:00 am IST
  cancelledAt: '2026-11-11T04:30:00.000Z', // 11 Nov, 10:00 am IST
  rider: { id: 'r1', name: 'Asha Rider', email: 'asha@example.com', phone: '9876543210' },
}

describe('adminRideSchema', () => {
  it('real ride → keeps bookedCount and the driver, accepts a null vehicle', () => {
    const ride = adminRideSchema.parse(realRide)
    expect(ride.bookedCount).toBe(2)
    expect(ride.driver.name).toBe('Dara Driver')
    expect(ride.vehicle).toBeNull()
  })

  it('a ride without bookedCount → fails', () => {
    const { bookedCount: _bookedCount, ...oldRide } = realRide
    expect(adminRideSchema.safeParse(oldRide).success).toBe(false)
  })
})

describe('adminRideBookingSchema', () => {
  it('a cancelled booking → keeps the rider’s contact and cancelledAt', () => {
    const parsed = adminRideBookingSchema.parse(booking)
    expect(parsed.rider.phone).toBe('9876543210')
    expect(parsed.cancelledAt).toBe('2026-11-11T04:30:00.000Z')
  })

  it('a confirmed booking → cancelledAt can be null', () => {
    expect(adminRideBookingSchema.safeParse({ ...booking, status: 'CONFIRMED', cancelledAt: null }).success).toBe(true)
  })
})

// GET /api/admin/rides/{id}, shaped like Swagger: the ride above with one stop at Vadodara and one booking.
const { bookedCount: _count, ...rideColumns } = realRide
const detail = {
  ...rideColumns,
  driver: { ...realRide.driver, phone: '9123456780' },
  bookedSeats: 2,
  legs: [
    { fromPosition: 0, toPosition: 1, fromLabel: 'Ahmedabad', toLabel: 'Vadodara', seatsBooked: 2, seatsFree: 1 },
    { fromPosition: 1, toPosition: 2, fromLabel: 'Vadodara', toLabel: 'Surat', seatsBooked: 2, seatsFree: 1 },
  ],
  bookings: [{ ...booking, status: 'CONFIRMED', cancelledAt: null, fromPosition: 0, toPosition: 2 }],
  auditLog: [{ id: 'a1', action: 'CREATED' }],
}

describe('adminRideDetailSchema', () => {
  it('a detail response → keeps the driver’s phone, the legs and the bookings', () => {
    const ride = adminRideDetailSchema.parse(detail)
    expect(ride.driver.phone).toBe('9123456780')
    expect(ride.legs.map((leg) => leg.toLabel)).toEqual(['Vadodara', 'Surat'])
    expect(ride.bookings[0].rider.name).toBe('Asha Rider')
  })

  it('fields the drawer does not use (auditLog) → dropped, not an error', () => {
    expect(adminRideDetailSchema.parse(detail)).not.toHaveProperty('auditLog')
  })

  it('a driver without a phone → fails', () => {
    const noPhone = { ...detail, driver: realRide.driver }
    expect(adminRideDetailSchema.safeParse(noPhone).success).toBe(false)
  })
})
