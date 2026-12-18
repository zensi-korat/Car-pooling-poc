import type { PublicRide } from '@/features/shared/rides/api/publicRideSchema'

import { CITIES } from '../rideSearch'
import type { RideSearchResult, SearchRidesParams } from './rideSearchSchema'

const DRIVERS = ['Ravi', 'Priya', 'Arjun', 'Meera', 'Karan']

// Straight-line distance between two points, in km.
function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const rad = Math.PI / 180
  const h =
    Math.sin(((bLat - aLat) * rad) / 2) ** 2 +
    Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(((bLng - aLng) * rad) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}

// Stand-in for GET /api/public/rides/search until the backend has it. Same inputs, same response shape; the rides
// are made up from the two cities (pairs further than 600 km apart have none), starting on the requested day.
export function mockSearchRides(params: SearchRidesParams): RideSearchResult {
  const from = CITIES.find((city) => city.lat === params.originLat && city.lng === params.originLng)
  const to = CITIES.find((city) => city.lat === params.destLat && city.lng === params.destLng)
  if (!from || !to || from === to) return { total: 0, items: [] }

  const km = distanceKm(from.lat, from.lng, to.lat, to.lng)
  if (km > 600) return { total: 0, items: [] }

  const firstDay = params.earliestDeparture ? new Date(params.earliestDeparture) : new Date('2026-12-19T18:30:00.000Z')
  const basePrice = Math.max(50, Math.round((km * 2) / 10) * 10)
  const rides: PublicRide[] = Array.from({ length: 8 }, (_, index) => ({
    id: `${from.slug}-${to.slug}-${index + 1}`,
    departureTime: new Date(firstDay.getTime() + (2 + index * 2) * 60 * 60 * 1000).toISOString(),
    originLabel: from.label,
    destLabel: to.label,
    fromStop: { position: 0, label: from.label },
    toStop: { position: 1, label: to.label },
    pickupDistanceKm: 0.4 + (index % 4) * 0.6,
    dropDistanceKm: 0.8 + (index % 3) * 0.5,
    unitPrice: String(basePrice + (index % 4) * 20),
    seatsFree: 1 + (index % 4),
    driverFirstName: DRIVERS[index % DRIVERS.length],
  })).filter((ride) => ride.seatsFree >= (params.seats ?? 1))

  return { total: rides.length, items: rides.slice(0, 5) }
}
