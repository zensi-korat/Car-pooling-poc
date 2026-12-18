import type { Stats } from './statsSchema'

// Stand-in for GET /api/public/stats until the backend has it. Made-up numbers: replace before going live.
export const statsMock: Stats = {
  riders: 12400,
  drivers: 1800,
  ridesCompleted: 3100,
  seatsBooked: 7400,
  kmShared: 48000,
}
