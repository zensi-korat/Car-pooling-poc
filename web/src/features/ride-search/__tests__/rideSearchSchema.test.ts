import { describe, expect, it } from 'vitest'

import { searchPublicRides } from '../api/rideSearchApi'
import { rideSearchResultSchema } from '../api/rideSearchSchema'
import { CITIES, toSearchRidesParams } from '../rideSearch'

const city = (slug: string) => CITIES.find((item) => item.slug === slug)!

describe('rideSearchResultSchema', () => {
  it('no matches → an empty list is valid', () => {
    expect(rideSearchResultSchema.parse({ total: 0, items: [] })).toEqual({ total: 0, items: [] })
  })

  it('a missing total → rejected', () => {
    expect(rideSearchResultSchema.safeParse({ items: [] }).success).toBe(false)
  })
})

describe('searchPublicRides (mock)', () => {
  it('a nearby pair → at most 5 rides, and the total of all matches', async () => {
    const result = await searchPublicRides(
      toSearchRidesParams({ from: city('ahmedabad'), to: city('vadodara'), seats: 1 }),
    )
    expect(result.items).toHaveLength(5)
    expect(result.total).toBeGreaterThanOrEqual(5)
  })

  it('more seats → only rides with that many free', async () => {
    const result = await searchPublicRides(toSearchRidesParams({ from: city('mumbai'), to: city('pune'), seats: 4 }))
    expect(result.items.every((ride) => ride.seatsFree >= 4)).toBe(true)
  })

  it('cities far apart → no rides', async () => {
    expect(
      (await searchPublicRides(toSearchRidesParams({ from: city('delhi'), to: city('kochi'), seats: 1 }))).total,
    ).toBe(0)
  })
})
