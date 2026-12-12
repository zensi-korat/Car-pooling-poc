import { describe, expect, it } from 'vitest'
import { kmBetween } from '../map'

// Ahmedabad → Vadodara → Surat → Mumbai, LocationIQ's real leg distances.
const legsKm = [115.6, 148.1, 276.6]

describe('kmBetween', () => {
  it('adds only the legs between the two stops', () => {
    expect(kmBetween(legsKm, 1, 2)).toBeCloseTo(148.1)
    expect(kmBetween(legsKm, 1, 3)).toBeCloseTo(424.7)
  })

  it('is the whole route from the first stop to the last', () => {
    expect(kmBetween(legsKm, 0, 3)).toBeCloseTo(540.3)
  })
})
