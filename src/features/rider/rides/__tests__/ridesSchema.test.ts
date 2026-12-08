import { describe, expect, it } from 'vitest'
import { searchRideSchema } from '../api/ridesSchema'

// One ride from a real GET /api/rides/search response.
const realResult = {
  id: '8105de4d-503e-42a1-9b57-9b19f09f2b84',
  driverId: '90bb4a61-5043-4560-abb9-0993f74acd9b',
  originLat: 23.0225,
  originLng: 72.5714,
  destLat: 19.076,
  destLng: 72.8777,
  originLabel: 'Ahmedabad',
  destLabel: 'Mumbai',
  departureTime: '2026-12-14T03:30:00.000Z', // 14 Dec, 9:00 am IST
  totalSeats: 4,
  seatsAvailable: 3,
  estimatedCost: '1350',
  status: 'SCHEDULED',
  createdAt: '2026-12-04T11:07:10.268Z',
  pickupDistanceKm: 0.9,
  dropDistanceKm: 2.5,
}

describe('searchRideSchema', () => {
  it('real search result → keeps both distances', () => {
    const ride = searchRideSchema.parse(realResult)
    expect(ride.pickupDistanceKm).toBe(0.9)
    expect(ride.dropDistanceKm).toBe(2.5)
  })

  it('a result without the distances → fails', () => {
    const { pickupDistanceKm: _pickup, dropDistanceKm: _drop, ...plainRide } = realResult
    expect(searchRideSchema.safeParse(plainRide).success).toBe(false)
  })
})
