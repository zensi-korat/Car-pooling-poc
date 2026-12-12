import { describe, expect, it } from 'vitest'
import type { Ride } from '@/features/shared/rides/api/rideSchema'
import type { Vehicle } from '@/features/shared/vehicles/api/vehicleSchema'
import { toDateTimeText } from '@/lib/dates'
import {
  fareRange,
  fareRows,
  getRideActions,
  inDrivingOrder,
  movePrices,
  pricePairs,
  priceErrorsByPair,
  pricesWithoutStop,
  readMyRideFilters,
  ridesForTab,
  toRideBody,
  toRideFormValues,
} from '../rides'

// Ahmedabad → Vadodara → Surat → Mumbai, from a real GET /api/rides/mine response.
const stops = ['Ahmedabad', 'Vadodara', 'Surat', 'Mumbai'].map((label, position) => ({
  id: `s${position}`,
  position,
  label,
  lat: 0,
  lng: 0,
}))

function ride(overrides: Partial<Ride>): Ride {
  return {
    id: '1',
    driverId: 'd1',
    originLabel: 'Ahmedabad',
    originLat: 23.02,
    originLng: 72.57,
    destLabel: 'Mumbai',
    destLat: 19.07,
    destLng: 72.87,
    departureTime: '2026-11-20T04:00:00.000Z', // 20 Nov, 9:30 am IST
    totalSeats: 4,
    seatsAvailable: 4,
    estimatedCost: '1200.00',
    status: 'SCHEDULED',
    vehicle: null,
    ...overrides,
  }
}

describe('getRideActions', () => {
  it('allows edit and cancel (not complete) on an earlier day', () => {
    expect(getRideActions(ride({}), new Date('2026-11-19T12:00:00.000Z'))).toEqual({
      canEdit: true,
      canCancel: true,
      canComplete: false,
    })
  })

  it('blocks editing once someone has booked a seat', () => {
    expect(getRideActions(ride({ seatsAvailable: 3 }), new Date('2026-11-19T12:00:00.000Z')).canEdit).toBe(false)
  })

  it('allows editing a ride with stopovers (the form holds them)', () => {
    expect(getRideActions(ride({ stops }), new Date('2026-11-19T12:00:00.000Z')).canEdit).toBe(true)
  })

  it('allows only editing once the departure day has started in India, before departure', () => {
    // 19 Nov 18:30 UTC = 20 Nov 00:00 IST
    expect(getRideActions(ride({}), new Date('2026-11-19T18:30:00.000Z'))).toEqual({
      canEdit: true,
      canCancel: false,
      canComplete: false,
    })
  })

  it('allows only complete once departed', () => {
    expect(getRideActions(ride({}), new Date('2026-11-20T04:00:00.000Z'))).toEqual({
      canEdit: false,
      canCancel: false,
      canComplete: true,
    })
  })

  it('allows nothing on a ride that is already closed', () => {
    const early = new Date('2026-11-01T00:00:00.000Z')
    const nothing = { canEdit: false, canCancel: false, canComplete: false }
    expect(getRideActions(ride({ status: 'CANCELLED' }), early)).toEqual(nothing)
    expect(getRideActions(ride({ status: 'COMPLETED' }), early)).toEqual(nothing)
  })
})

describe('fareRows', () => {
  it('real grid in server order → named rows by pickup stop, then drop stop', () => {
    const prices = [
      { fromPosition: 0, toPosition: 1, price: '320' },
      { fromPosition: 1, toPosition: 2, price: '380' },
      { fromPosition: 2, toPosition: 3, price: '700' },
      { fromPosition: 0, toPosition: 2, price: '650' },
      { fromPosition: 1, toPosition: 3, price: '1050' },
      { fromPosition: 0, toPosition: 3, price: '1350' },
    ]
    expect(fareRows(ride({ stops, prices }))).toEqual([
      { from: 'Ahmedabad', to: 'Vadodara', price: '320' },
      { from: 'Ahmedabad', to: 'Surat', price: '650' },
      { from: 'Ahmedabad', to: 'Mumbai', price: '1350' },
      { from: 'Vadodara', to: 'Surat', price: '380' },
      { from: 'Vadodara', to: 'Mumbai', price: '1050' },
      { from: 'Surat', to: 'Mumbai', price: '700' },
    ])
  })

  it('no grid or no stops → no rows', () => {
    expect(fareRows(ride({ stops }))).toEqual([])
    expect(fareRows(ride({ prices: [{ fromPosition: 0, toPosition: 1, price: '1200' }] }))).toEqual([])
  })
})

describe('ridesForTab', () => {
  const rides = [
    ride({ id: 'late', departureTime: '2026-12-01T04:00:00.000Z' }),
    ride({ id: 'done', status: 'COMPLETED', departureTime: '2026-11-01T04:00:00.000Z' }),
    ride({ id: 'soon', departureTime: '2026-11-15T04:00:00.000Z' }),
    ride({ id: 'done-later', status: 'COMPLETED', departureTime: '2026-11-05T04:00:00.000Z' }),
  ]

  it('keeps one status and lists upcoming rides soonest first', () => {
    expect(ridesForTab(rides, 'SCHEDULED').map((r) => r.id)).toEqual(['soon', 'late'])
  })

  it('lists past rides newest first', () => {
    expect(ridesForTab(rides, 'COMPLETED').map((r) => r.id)).toEqual(['done-later', 'done'])
  })
})

describe('pricePairs', () => {
  it('lists every pickup → drop pair, grouped by pickup stop', () => {
    expect(pricePairs(4).map(({ key }) => key)).toEqual(['0-1', '0-2', '0-3', '1-2', '1-3', '2-3'])
  })

  it('a route without stopovers has one pair, the whole trip', () => {
    expect(pricePairs(2)).toEqual([{ from: 0, to: 1, key: '0-1' }])
  })
})

const ahmedabad = { id: 'a', label: 'Ahmedabad', address: 'Gujarat', lat: 23.0225, lng: 72.5714 }
const vadodara = { id: 'v', label: 'Vadodara', address: 'Gujarat', lat: 22.3072, lng: 73.1812 }
const surat = { id: 's', label: 'Surat', address: 'Gujarat', lat: 21.1702, lng: 72.8311 }

// Ahmedabad (0) → Vadodara (1) → Surat (2) → Mumbai (3)
const grid = { '0-1': '320', '0-2': '650', '0-3': '1350', '1-2': '380', '1-3': '1050', '2-3': '700' }

describe('movePrices', () => {
  it('moves each price to its new positions, and drops pairs that lost a stop or now run backwards', () => {
    const swapped = (position: number) => [0, 2, 1, 3][position]
    expect(movePrices({ '0-1': '320', '1-2': '380', '2-3': '700' }, swapped)).toEqual({ '0-2': '320', '1-3': '700' })
    expect(movePrices({ '0-1': '320', '0-3': '1350' }, (position) => (position === 1 ? undefined : position))).toEqual({
      '0-3': '1350',
    })
  })
})

describe('priceErrorsByPair', () => {
  const labels = ['Ahmedabad', 'Surat', 'Vapi', 'Mumbai Suburban District']

  it('puts the server message on the pair it names (a real 400)', () => {
    const message = 'Price ₹19 is too low for Ahmedabad → Mumbai Suburban District (~434 km, allowed ₹434–₹4,337)'
    expect(priceErrorsByPair([message], labels)).toEqual({ '0-3': message })
  })

  it('leaves out messages that name no pair of this route', () => {
    expect(priceErrorsByPair(['Incomplete price grid'], labels)).toEqual({})
  })
})

describe('pricesWithoutStop', () => {
  it('removing Vadodara keeps the prices that never touched it, under their new positions', () => {
    expect(pricesWithoutStop(grid, 1)).toEqual({ '0-1': '650', '0-2': '1350', '1-2': '700' })
  })
})

describe('inDrivingOrder', () => {
  it('puts Vadodara before Surat and moves the prices along (Surat → Vadodara would run backwards: dropped)', () => {
    // Entered as Ahmedabad (0) → Surat (1) → Vadodara (2) → Mumbai (3)
    const typed = { '0-1': '400', '0-2': '200', '0-3': '300', '1-2': '300', '1-3': '300', '2-3': '400' }
    expect(inDrivingOrder(ahmedabad, [surat, vadodara], typed)).toEqual({
      stopovers: [vadodara, surat],
      prices: { '0-1': '200', '0-2': '400', '0-3': '300', '1-3': '400', '2-3': '300' },
    })
  })

  it('is undefined when the stops are already in order, or a row is still empty', () => {
    expect(inDrivingOrder(ahmedabad, [vadodara, surat], grid)).toBeUndefined()
    expect(inDrivingOrder(ahmedabad, [surat, null], grid)).toBeUndefined()
  })
})

describe('fareRange', () => {
  it('allows ₹1–₹10 per straight-line km, rounded inwards (Ahmedabad → Surat is ~207.7 km)', () => {
    expect(fareRange(ahmedabad, surat)).toEqual({ min: 208, max: 2076 })
  })
})

describe('toRideBody', () => {
  const values = {
    origin: { id: 'a', label: 'Kalupur Railway Station', address: 'Ahmedabad', lat: 23.0247, lng: 72.6031 },
    destination: { id: 'b', label: 'Iskcon Cross Roads', address: 'Ahmedabad', lat: 23.0273, lng: 72.5075 },
    departureTime: '2026-11-20T09:30',
    estimatedCost: ' 1200 ',
    vehicleId: 'v1',
    stopovers: [],
    prices: {},
  }

  it('spreads the places into label + lat + lng, and writes the fare with two decimals', () => {
    expect(toRideBody(values)).toEqual({
      originLabel: 'Kalupur Railway Station',
      originLat: 23.0247,
      originLng: 72.6031,
      destLabel: 'Iskcon Cross Roads',
      destLat: 23.0273,
      destLng: 72.5075,
      departureTime: new Date('2026-11-20T09:30').toISOString(),
      estimatedCost: '1200.00',
      vehicleId: 'v1',
    })
  })

  it('fills the in-between stops and the price grid', () => {
    const prices = [
      { fromPosition: 0, toPosition: 1, price: '320' },
      { fromPosition: 0, toPosition: 3, price: '1350' },
    ]
    const values = toRideFormValues(ride({ stops, prices }), [])
    expect(values.stopovers.map((stop) => stop?.label)).toEqual(['Vadodara', 'Surat'])
    expect(values.prices).toEqual({ '0-1': '320', '0-3': '1350' })
  })

  it('keeps paise', () => {
    expect(toRideBody({ ...values, estimatedCost: '1200.5' }).estimatedCost).toBe('1200.50')
  })

  it('with stopovers: sends the stops and every pair price instead of the total fare', () => {
    const body = toRideBody({
      ...values,
      stopovers: [vadodara],
      prices: { '0-1': '320', '0-2': '650.5', '1-2': '380' },
    })
    expect(body.estimatedCost).toBeUndefined()
    expect(body.stopovers).toEqual([{ label: 'Vadodara', lat: 22.3072, lng: 73.1812 }])
    expect(body.prices).toEqual([
      { fromPosition: 0, toPosition: 1, price: '320.00' },
      { fromPosition: 0, toPosition: 2, price: '650.50' },
      { fromPosition: 1, toPosition: 2, price: '380.00' },
    ])
  })
})

describe('toRideFormValues', () => {
  const swift: Vehicle = {
    id: 'v1',
    make: 'Maruti',
    model: 'Swift',
    colour: 'White',
    plateNumber: 'GJ01AB1234',
    seatCapacity: 4,
    status: 'APPROVED',
    rejectionNote: null,
    reviewedAt: null,
    createdAt: '2026-11-01T00:00:00.000Z',
    documents: [],
  }
  const withSwift = ride({ vehicle: { make: 'Maruti', model: 'Swift', colour: 'White', plate: 'GJ01AB1234' } })

  it('fills the form from the ride, finding the vehicle by its plate', () => {
    expect(toRideFormValues(withSwift, [swift])).toEqual({
      origin: { id: '1-origin', label: 'Ahmedabad', address: '', lat: 23.02, lng: 72.57 },
      destination: { id: '1-dest', label: 'Mumbai', address: '', lat: 19.07, lng: 72.87 },
      departureTime: toDateTimeText(new Date('2026-11-20T04:00:00.000Z')),
      estimatedCost: '1200.00',
      vehicleId: 'v1',
      stopovers: [],
      prices: {},
    })
  })

  it('fills the in-between stops and the price grid', () => {
    const prices = [
      { fromPosition: 0, toPosition: 1, price: '320' },
      { fromPosition: 0, toPosition: 3, price: '1350' },
    ]
    const values = toRideFormValues(ride({ stops, prices }), [])
    expect(values.stopovers.map((stop) => stop?.label)).toEqual(['Vadodara', 'Surat'])
    expect(values.prices).toEqual({ '0-1': '320', '0-3': '1350' })
  })

  it('leaves the vehicle empty when no vehicle has that plate', () => {
    expect(toRideFormValues(withSwift, [{ ...swift, plateNumber: 'MH12XY9999' }]).vehicleId).toBe('')
  })

  it('turns back into the same body it came from', () => {
    const body = toRideBody(toRideFormValues(withSwift, [swift]))
    expect(body.departureTime).toBe('2026-11-20T04:00:00.000Z')
    expect([body.originLat, body.destLng, body.estimatedCost]).toEqual([23.02, 72.87, '1200.00'])
  })
})

const read = (query: string) => readMyRideFilters(new URLSearchParams(query))

describe('readMyRideFilters', () => {
  it('reads a known tab', () => {
    expect(read('status=CANCELLED')).toEqual({ status: 'CANCELLED' })
  })

  it('ignores the default tab and unknown values', () => {
    expect(read('status=SCHEDULED')).toEqual({ status: undefined })
    expect(read('status=nope')).toEqual({ status: undefined })
    expect(read('')).toEqual({ status: undefined })
  })
})
