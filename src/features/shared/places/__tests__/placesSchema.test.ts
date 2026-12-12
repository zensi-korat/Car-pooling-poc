import { describe, expect, it } from 'vitest'
import { roadRouteSchema } from '../api/placesSchema'

describe('roadRouteSchema', () => {
  it('flips points to [lat, lng] and turns metres into km, in total and per leg', () => {
    const response = {
      routes: [
        {
          geometry: {
            coordinates: [
              [72.57, 23.02],
              [73.18, 22.31],
              [72.83, 21.17],
            ],
          },
          distance: 263697.6,
          legs: [{ distance: 115563.5 }, { distance: 148134.1 }],
        },
      ],
    }

    const route = roadRouteSchema.parse(response)

    expect(route.line).toEqual([
      [23.02, 72.57],
      [22.31, 73.18],
      [21.17, 72.83],
    ])
    expect(route.km).toBeCloseTo(263.7)
    expect(route.legsKm[0]).toBeCloseTo(115.56)
    expect(route.legsKm[1]).toBeCloseTo(148.13)
  })

  it('rejects an answer without a route', () => {
    expect(roadRouteSchema.safeParse({ routes: [] }).success).toBe(false)
  })
})
