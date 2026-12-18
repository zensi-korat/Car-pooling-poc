import { describe, expect, it } from 'vitest'

import { formatDeparture, formatPrice } from '../rides'

describe('formatPrice', () => {
  it.each([
    ['150', '₹150'],
    ['1250', '₹1,250'],
    ['150.5', '₹150.50'],
  ])('"%s" → %s', (price, expected) => {
    expect(formatPrice(price)).toBe(expected)
  })
})

describe('formatDeparture', () => {
  it('a UTC time → the day and time in India', () => {
    expect(formatDeparture('2026-12-20T02:00:00.000Z')).toEqual({ day: 'Sun, 20 Dec', time: '7:30 am' }) // 7:30 am IST
  })

  it('late evening UTC → the next day in India', () => {
    expect(formatDeparture('2026-12-20T20:00:00.000Z')).toEqual({ day: 'Mon, 21 Dec', time: '1:30 am' }) // 1:30 am IST
  })
})
