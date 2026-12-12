import { describe, expect, it } from 'vitest'
import { searchRideSchema } from '../api/ridesSchema'

const ahmedabad = { id: 'f0de850a', position: 0, label: 'Ahmedabad', lat: 23.0225, lng: 72.5714 }
const mumbai = { id: 'df7f1c13', position: 3, label: 'Mumbai', lat: 19.076, lng: 72.8777 }

// One ride from a real GET /api/rides/search response: Ahmedabad → Vadodara → Surat → Mumbai.
const realResult = {
  id: '72d1ed61-a20c-4aca-badc-4bed767fbf92',
  driverId: '90bb4a61-5043-4560-abb9-0993f74acd9b',
  originLat: 23.0225,
  originLng: 72.5714,
  destLat: 19.076,
  destLng: 72.8777,
  originLabel: 'Ahmedabad',
  destLabel: 'Mumbai',
  departureTime: '2026-12-16T00:30:00.000Z', // 16 Dec, 6:00 am IST
  totalSeats: 4,
  seatsAvailable: 3,
  estimatedCost: '1200',
  status: 'SCHEDULED',
  createdAt: '2026-12-09T04:59:03.439Z',
  pickupDistanceKm: 0.9,
  dropDistanceKm: 2.5,
  fromStop: ahmedabad,
  toStop: mumbai,
  unitPrice: '1200',
  seatsFree: 3,
  stops: [
    ahmedabad,
    { id: '2a58f9aa', position: 1, label: 'Vadodara', lat: 22.3072, lng: 73.1812 },
    { id: '7b2d519d', position: 2, label: 'Surat', lat: 21.1702, lng: 72.8311 },
    mumbai,
  ],
}

describe('searchRideSchema', () => {
  it('real search result → keeps both distances', () => {
    const ride = searchRideSchema.parse(realResult)
    expect(ride.pickupDistanceKm).toBe(0.9)
    expect(ride.dropDistanceKm).toBe(2.5)
  })

  it('real search result → keeps the matched stretch, its price and free seats, and every stop', () => {
    const ride = searchRideSchema.parse(realResult)
    expect([ride.fromStop.label, ride.toStop.label, ride.toStop.position]).toEqual(['Ahmedabad', 'Mumbai', 3])
    expect([ride.unitPrice, ride.seatsFree]).toEqual(['1200', 3])
    expect(ride.stops?.map((stop) => stop.label)).toEqual(['Ahmedabad', 'Vadodara', 'Surat', 'Mumbai'])
  })

  it('search sends no price grid → still parses', () => {
    expect(searchRideSchema.parse(realResult).prices).toBeUndefined()
  })

  it('a result without the distances → fails', () => {
    const { pickupDistanceKm: _pickup, dropDistanceKm: _drop, ...plainRide } = realResult
    expect(searchRideSchema.safeParse(plainRide).success).toBe(false)
  })

  it('a result without the matched stretch → fails', () => {
    const { fromStop: _from, toStop: _to, ...plainRide } = realResult
    expect(searchRideSchema.safeParse(plainRide).success).toBe(false)
  })
})
