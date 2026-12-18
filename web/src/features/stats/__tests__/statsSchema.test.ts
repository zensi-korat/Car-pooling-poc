import { describe, expect, it } from 'vitest'

import { getStats } from '../api/statsApi'
import { statsSchema } from '../api/statsSchema'

// Shaped like GET /api/public/stats (BACKEND-public-endpoints.md, section 2).
const serverStats = { riders: 12400, drivers: 1800, ridesCompleted: 3100, seatsBooked: 7400, kmShared: 48000 }

describe('statsSchema', () => {
  it('a server response → parsed as it is', () => {
    expect(statsSchema.parse(serverStats)).toEqual(serverStats)
  })

  it('without kmShared → still valid', () => {
    const { kmShared: _, ...withoutKm } = serverStats
    expect(statsSchema.parse(withoutKm)).toEqual(withoutKm)
  })

  it('a count as text → rejected', () => {
    expect(statsSchema.safeParse({ ...serverStats, riders: '12400' }).success).toBe(false)
  })
})

describe('getStats', () => {
  it('the mock data → passes the schema', async () => {
    expect((await getStats()).riders).toBe(12400)
  })
})
