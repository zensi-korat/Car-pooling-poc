import { statsMock } from './statsMock'
import { statsSchema, type Stats } from './statsSchema'

// GET /api/public/stats → site-wide counts (cached by the backend for about an hour). Not built on the backend yet:
// until then this checks the mock with the same schema.
export async function getStats(): Promise<Stats> {
  return statsSchema.parse(statsMock)
}
