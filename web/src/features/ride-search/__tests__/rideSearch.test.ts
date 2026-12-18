import { describe, expect, it } from 'vitest'

import { CITIES, readRideSearch, toSearchRidesParams } from '../rideSearch'

const ahmedabad = CITIES.find((city) => city.slug === 'ahmedabad')!
const vadodara = CITIES.find((city) => city.slug === 'vadodara')!

describe('readRideSearch', () => {
  it('a full search → the two cities, the day and the seats', () => {
    expect(readRideSearch({ from: 'ahmedabad', to: 'vadodara', date: '2026-12-20', seats: '2' })).toEqual({
      from: ahmedabad,
      to: vadodara,
      date: '2026-12-20',
      seats: 2,
    })
  })

  it('nothing in the URL → no cities, no day, 1 seat', () => {
    expect(readRideSearch({})).toEqual({ from: undefined, to: undefined, date: undefined, seats: 1 })
  })

  it('a repeated param → the first one is used', () => {
    expect(readRideSearch({ from: ['vadodara', 'ahmedabad'] }).from).toEqual(vadodara)
  })

  it.each([
    ['an unknown city', { from: 'atlantis' }, 'from'],
    ['a day that does not exist', { date: '2026-02-31' }, 'date'],
    ['a date in another format', { date: '20/12/2026' }, 'date'],
  ] as const)('%s → undefined', (_, searchParams, key) => {
    expect(readRideSearch(searchParams)[key]).toBeUndefined()
  })

  it.each(['0', '9', 'two', '1.5'])('seats "%s" → 1', (seats) => {
    expect(readRideSearch({ seats }).seats).toBe(1)
  })
})

describe('toSearchRidesParams', () => {
  it('two cities → their coordinates, no time window', () => {
    expect(toSearchRidesParams({ from: ahmedabad, to: vadodara, seats: 1 })).toEqual({
      originLat: 23.0225,
      originLng: 72.5714,
      destLat: 22.3072,
      destLng: 73.1812,
      seats: 1,
    })
  })

  it('a day → that whole day in India, sent in UTC', () => {
    const params = toSearchRidesParams({ from: ahmedabad, to: vadodara, date: '2026-12-20', seats: 1 })
    expect(params.earliestDeparture).toBe('2026-12-19T18:30:00.000Z') // 20 Dec, 12:00 am IST
    expect(params.latestDeparture).toBe('2026-12-20T18:29:59.000Z') // 20 Dec, 11:59:59 pm IST
  })
})
