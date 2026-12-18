import { describe, expect, it } from 'vitest'

import { getPopularRoute, listPopularRoutes } from '../api/popularRoutesApi'
import { popularRouteSchema } from '../api/popularRoutesSchema'

// Shaped like one item of GET /api/public/routes (BACKEND-public-endpoints.md, section 4).
const serverRoute = {
  slug: 'ahmedabad-to-vadodara',
  fromLabel: 'Ahmedabad',
  toLabel: 'Vadodara',
  upcomingRides: 12,
  lowestPrice: '150',
}

describe('popularRouteSchema', () => {
  it('a server item → parsed as it is', () => {
    expect(popularRouteSchema.parse(serverRoute)).toEqual(serverRoute)
  })

  it('no rides → lowestPrice null is accepted', () => {
    expect(popularRouteSchema.parse({ ...serverRoute, upcomingRides: 0, lowestPrice: null }).lowestPrice).toBeNull()
  })

  it.each([
    ['lowestPrice as a number', { ...serverRoute, lowestPrice: 150 }],
    ['a missing slug', { ...serverRoute, slug: undefined }],
  ])('%s → rejected', (_, item) => {
    expect(popularRouteSchema.safeParse(item).success).toBe(false)
  })
})

describe('listPopularRoutes', () => {
  it('the mock data → passes the schema (8 routes)', async () => {
    expect(await listPopularRoutes()).toHaveLength(8)
  })
})

describe('getPopularRoute', () => {
  it('a known slug → the route with at most 5 rides', async () => {
    const route = await getPopularRoute('mumbai-to-pune')
    expect(route?.toLabel).toBe('Pune')
    expect(route?.rides).toHaveLength(5)
  })

  it('a route without rides → an empty list', async () => {
    expect((await getPopularRoute('kochi-to-munnar'))?.rides).toEqual([])
  })

  it('an unknown slug → null', async () => {
    expect(await getPopularRoute('nowhere-to-anywhere')).toBeNull()
  })
})
