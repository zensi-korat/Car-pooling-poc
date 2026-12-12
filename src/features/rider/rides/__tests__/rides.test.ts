import { describe, expect, it } from 'vitest'
import type { SearchRide } from '../api/ridesSchema'
import { routePoints, toBookRideBody, toSearchParams } from '../rides'

describe('toBookRideBody', () => {
  // A real search result matched on part of the ride: Vadodara → Surat of Ahmedabad → Mumbai.
  const ride = {
    id: 'bc778c74',
    fromStop: { id: 'a8809163', position: 1, label: 'Vadodara', lat: 22.3072, lng: 73.1812 },
    toStop: { id: '89699414', position: 2, label: 'Surat', lat: 21.1702, lng: 72.8311 },
    unitPrice: '380',
  } as SearchRide

  it('matched stretch + seats → the stop ids and the per-seat price as it came', () => {
    expect(toBookRideBody(ride, 2)).toEqual({
      seats: 2,
      fromStopId: 'a8809163',
      toStopId: '89699414',
      expectedPrice: '380',
    })
  })
})

// Ahmedabad → Mumbai via Vadodara and Surat.
const stops = [
  { id: 's0', position: 0, label: 'Ahmedabad', lat: 23.0225, lng: 72.5714 },
  { id: 's1', position: 1, label: 'Vadodara', lat: 22.3072, lng: 73.1812 },
  { id: 's2', position: 2, label: 'Surat', lat: 21.1702, lng: 72.8311 },
  { id: 's3', position: 3, label: 'Mumbai', lat: 19.076, lng: 72.8777 },
]

describe('routePoints', () => {
  it('goes through every stop in driving order', () => {
    expect(routePoints({ stops } as SearchRide)).toEqual([
      [23.0225, 72.5714],
      [22.3072, 73.1812],
      [21.1702, 72.8311],
      [19.076, 72.8777],
    ])
  })

  it('falls back to the two ends when the server sent no stops', () => {
    const ride = { originLat: 23.0225, originLng: 72.5714, destLat: 19.076, destLng: 72.8777 } as SearchRide
    expect(routePoints(ride)).toEqual([
      [23.0225, 72.5714],
      [19.076, 72.8777],
    ])
  })
})

const kalupur = { id: 'a', label: 'Kalupur Railway Station', address: 'Ahmedabad', lat: 23.0247, lng: 72.6031 }
const iskcon = { id: 'b', label: 'Iskcon Cross Roads', address: 'Ahmedabad', lat: 23.0273, lng: 72.5075 }

describe('toSearchParams', () => {
  it('sends only the route when no dates are chosen', () => {
    expect(toSearchParams({ origin: kalupur, destination: iskcon, dates: {}, seats: '1' })).toEqual({
      originLat: 23.0247,
      originLng: 72.6031,
      destLat: 23.0273,
      destLng: 72.5075,
    })
  })

  it('turns the day range into a window from the first day’s start to the last day’s end', () => {
    const params = toSearchParams({
      origin: kalupur,
      destination: iskcon,
      dates: { from: '2026-11-20', to: '2026-11-21' },
      seats: '1',
    })
    expect(params.earliestDeparture).toBe(new Date(2026, 10, 20, 0, 0, 0, 0).toISOString())
    expect(params.latestDeparture).toBe(new Date(2026, 10, 21, 23, 59, 59, 999).toISOString())
  })

  it('sends seats as a number when more than 1 is chosen', () => {
    expect(toSearchParams({ origin: kalupur, destination: iskcon, dates: {}, seats: '3' }).seats).toBe(3)
  })
})
