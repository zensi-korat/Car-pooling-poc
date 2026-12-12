// A point in Leaflet's order: [latitude, longitude].
export type LatLng = [number, number]

// The road km between two stops of a route. Leg i runs from stop i to stop i + 1, so it's the legs in between.
export function kmBetween(legsKm: number[], from: number, to: number): number {
  return legsKm.slice(from, to).reduce((sum, km) => sum + km, 0)
}
