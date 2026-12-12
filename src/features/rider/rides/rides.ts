import type { LatLng } from '@/features/shared/map/map'
import type { Ride } from '@/features/shared/rides/api/rideSchema'
import { fromDateText } from '@/lib/dates'
import type { BookRideBody, SearchFormValues, SearchRide, SearchRidesParams } from './api/ridesSchema'

// A search result → the booking body: the stretch the server matched, at the price the rider was shown.
export function toBookRideBody(ride: SearchRide, seats: number): BookRideBody {
  return { seats, fromStopId: ride.fromStop.id, toStopId: ride.toStop.id, expectedPrice: ride.unitPrice }
}

// The points the road line goes through: every stop in driving order, or just the two ends when there are none.
export function routePoints(ride: Ride): LatLng[] {
  const stops = ride.stops ?? []
  if (stops.length >= 2) return stops.map((stop) => [stop.lat, stop.lng])
  return [
    [ride.originLat, ride.originLng],
    [ride.destLat, ride.destLng],
  ]
}

// Form values → search params. Call it only after the form passed searchFormSchema.
// The day range becomes a time window: the first day's start to the last day's end (the browser's clock).
// Seats are sent only above 1, the server's default.
export function toSearchParams({ origin, destination, dates, seats }: SearchFormValues): SearchRidesParams {
  if (!origin || !destination) throw new Error('Both places are required')
  const params: SearchRidesParams = {
    originLat: origin.lat,
    originLng: origin.lng,
    destLat: destination.lat,
    destLng: destination.lng,
  }
  if (dates.from) params.earliestDeparture = fromDateText(dates.from).toISOString()
  if (dates.to) {
    const end = fromDateText(dates.to)
    end.setHours(23, 59, 59, 999)
    params.latestDeparture = end.toISOString()
  }
  if (Number(seats) > 1) params.seats = Number(seats)
  return params
}
