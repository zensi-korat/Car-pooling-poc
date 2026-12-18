import { describe, expect, it } from 'vitest'

import { publicRideSchema } from '../api/publicRideSchema'

// Shaped like one item of GET /api/public/rides/search (section 1).
const serverRide = {
  id: 'ride-1',
  departureTime: '2026-12-20T02:00:00.000Z', // 20 Dec, 7:30 am IST
  originLabel: 'Ahmedabad',
  destLabel: 'Mumbai',
  fromStop: { position: 0, label: 'Ahmedabad' },
  toStop: { position: 1, label: 'Vadodara' },
  pickupDistanceKm: 0.9,
  dropDistanceKm: 2.1,
  unitPrice: '300',
  seatsFree: 2,
  driverFirstName: 'Ravi',
}

describe('publicRideSchema', () => {
  it('a server item → parsed as it is', () => {
    expect(publicRideSchema.parse(serverRide)).toEqual(serverRide)
  })

  it('stop ids and coordinates → dropped', () => {
    const withExtras = { ...serverRide, fromStop: { ...serverRide.fromStop, id: 's1', lat: 23.02, lng: 72.57 } }
    expect(publicRideSchema.parse(withExtras)).toEqual(serverRide)
  })
})
