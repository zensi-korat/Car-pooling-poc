import { rideStatusSchema, type Ride, type RideStatus } from '@/features/shared/rides/api/rideSchema'
import type { Place } from '@/features/shared/places/api/placesSchema'
import type { Vehicle } from '@/features/shared/vehicles/api/vehicleSchema'
import { isBeforeDepartureDay, toDateTimeText } from '@/lib/dates'
import type { RideBody, RideFormValues } from './api/ridesSchema'

type RideActions = { canEdit: boolean; canCancel: boolean; canComplete: boolean }

// The server's rules: edit only before departure and while nobody has booked a seat, cancel only before
// the departure day starts (IST), complete only once departed.
export function getRideActions(ride: Ride, now: Date): RideActions {
  if (ride.status !== 'SCHEDULED') return { canEdit: false, canCancel: false, canComplete: false }
  const departed = now >= new Date(ride.departureTime)
  return {
    canEdit: !departed && ride.seatsAvailable === ride.totalSeats,
    canCancel: isBeforeDepartureDay(ride.departureTime, now),
    canComplete: departed,
  }
}

// Upcoming rides soonest first (the ones waiting to be completed come on top), past ones newest first.
export function ridesForTab(rides: Ride[], status: RideStatus): Ride[] {
  const direction = status === 'SCHEDULED' ? 1 : -1
  return rides
    .filter((ride) => ride.status === status)
    .sort((a, b) => direction * a.departureTime.localeCompare(b.departureTime))
}

export type FareRow = { from: string; to: string; price: string }

// The price grid (stop positions) → rows with stop names, by pickup stop then drop stop.
// Empty when the ride has no grid or no stops (only /api/rides/mine sends both).
export function fareRows(ride: Ride): FareRow[] {
  const labels = new Map(ride.stops?.map((stop) => [stop.position, stop.label]))
  return (ride.prices ?? [])
    .toSorted((a, b) => a.fromPosition - b.fromPosition || a.toPosition - b.toPosition)
    .flatMap(({ fromPosition, toPosition, price }) => {
      const from = labels.get(fromPosition)
      const to = labels.get(toPosition)
      return from && to ? [{ from, to, price }] : []
    })
}

export type PricePair = { from: number; to: number; key: string }

// Every pickup → drop pair of a route with `stopCount` stops (origin and destination included), in the order the
// form lists them: 0→1, 0→2, …, 1→2, … `key` names the pair in the form's prices ("0-2").
export function pricePairs(stopCount: number): PricePair[] {
  return Array.from({ length: stopCount }, (_, from) =>
    Array.from({ length: stopCount - from - 1 }, (_, index) => {
      const to = from + index + 1
      return { from, to, key: `${from}-${to}` }
    }),
  ).flat()
}

type Prices = RideFormValues['prices']

// Moves each price to its pair's new stop positions. `newPosition` gives a stop's new position, or undefined when the
// stop is gone; a pair that lost a stop, or now runs backwards, loses its price.
export function movePrices(prices: Prices, newPosition: (position: number) => number | undefined): Prices {
  return Object.fromEntries(
    Object.entries(prices).flatMap(([key, price]) => {
      const [from, to] = key.split('-').map((position) => newPosition(Number(position)))
      return from !== undefined && to !== undefined && from < to ? [[`${from}-${to}`, price]] : []
    }),
  )
}

// The server names a bad price by its stops ("… too low for Ahmedabad → Surat (~252 km, allowed ₹252–₹2,520)").
// Finds the pair each message is about, as { "0-1": message }. Messages that name no pair are left out.
export function priceErrorsByPair(messages: string[], stopLabels: string[]): Record<string, string> {
  return Object.fromEntries(
    pricePairs(stopLabels.length).flatMap(({ from, to, key }) => {
      const message = messages.find((text) => text.includes(`${stopLabels[from]} → ${stopLabels[to]}`))
      return message ? [[key, message]] : []
    }),
  )
}

// Removing the stop at `removed` moves every later stop up one position.
export function pricesWithoutStop(prices: Prices, removed: number): Prices {
  return movePrices(prices, (position) => {
    if (position === removed) return undefined
    return position > removed ? position - 1 : position
  })
}

// The stopovers sorted by straight-line distance from the start, which on a one-way trip is the driving order, with
// their prices moved along. Undefined when they're already in that order, or a stop row is still empty.
export function inDrivingOrder(
  origin: Place,
  stopovers: (Place | null)[],
  prices: Prices,
): { stopovers: Place[]; prices: Prices } | undefined {
  const stops = stopovers.filter((stop) => stop !== null)
  if (stops.length < 2 || stops.length < stopovers.length) return undefined
  const sorted = stops.toSorted((a, b) => distanceFrom(origin, a) - distanceFrom(origin, b))
  if (sorted.every((stop, index) => stop === stops[index])) return undefined
  const destination = stops.length + 1
  return {
    stopovers: sorted,
    prices: movePrices(prices, (position) =>
      position === 0 || position === destination ? position : sorted.indexOf(stops[position - 1]) + 1,
    ),
  }
}

// Only for comparing distances: squared, and a degree of longitude is shorter away from the equator.
function distanceFrom(origin: Place, place: Place): number {
  const x = (place.lng - origin.lng) * Math.cos((origin.lat * Math.PI) / 180)
  const y = place.lat - origin.lat
  return x * x + y * y
}

// The server's fare rule, read from its error ("~434 km, allowed ₹434–₹4,337"): ₹1–₹10 per straight-line km.
// Rounded inwards so the hint never suggests a price the server rejects.
export function fareRange(from: Place, to: Place): { min: number; max: number } {
  const radians = (degrees: number) => (degrees * Math.PI) / 180
  const a =
    Math.sin(radians(to.lat - from.lat) / 2) ** 2 +
    Math.cos(radians(from.lat)) * Math.cos(radians(to.lat)) * Math.sin(radians(to.lng - from.lng) / 2) ** 2
  const km = 2 * 6371 * Math.asin(Math.sqrt(a))
  return { min: Math.ceil(km), max: Math.floor(km * 10) }
}

// A ride → the form's starting values, for editing.
export function toRideFormValues(ride: Ride, vehicles: Vehicle[]): RideFormValues {
  const stopovers = (ride.stops ?? []).slice(1, -1)
  return {
    origin: { id: `${ride.id}-origin`, label: ride.originLabel, address: '', lat: ride.originLat, lng: ride.originLng },
    destination: { id: `${ride.id}-dest`, label: ride.destLabel, address: '', lat: ride.destLat, lng: ride.destLng },
    departureTime: toDateTimeText(new Date(ride.departureTime)),
    estimatedCost: ride.estimatedCost,
    // A ride carries only a snapshot of its vehicle (no id), so find the vehicle by its plate.
    vehicleId: vehicles.find((vehicle) => vehicle.plateNumber === ride.vehicle?.plate)?.id ?? '',
    stopovers: stopovers.map((stop) => ({ id: stop.id, label: stop.label, address: '', lat: stop.lat, lng: stop.lng })),
    prices:
      stopovers.length > 0
        ? Object.fromEntries(
            (ride.prices ?? []).map((price) => [`${price.fromPosition}-${price.toPosition}`, price.price]),
          )
        : {},
  }
}

// Form values → the POST / PATCH body. Call it only after the form passed rideFormSchema.
// departureTime is the browser's local time ("2026-11-20T09:30").
export function toRideBody(values: RideFormValues): RideBody {
  const { origin, destination } = values
  if (!origin || !destination) throw new Error('Both places are required')
  const stopovers = values.stopovers.flatMap((stop) =>
    stop ? [{ label: stop.label, lat: stop.lat, lng: stop.lng }] : [],
  )
  const route = {
    originLabel: origin.label,
    originLat: origin.lat,
    originLng: origin.lng,
    destLabel: destination.label,
    destLat: destination.lat,
    destLng: destination.lng,
    departureTime: new Date(values.departureTime).toISOString(),
    vehicleId: values.vehicleId,
  }
  if (stopovers.length === 0) return { ...route, estimatedCost: Number(values.estimatedCost).toFixed(2) }
  const prices = pricePairs(stopovers.length + 2).map(({ from, to, key }) => ({
    fromPosition: from,
    toPosition: to,
    price: Number(values.prices[key]).toFixed(2),
  }))
  return { ...route, stopovers, prices }
}

export const DEFAULT_TAB: RideStatus = 'SCHEDULED'

// ?status=COMPLETED → that tab. The default tab stays out of the URL; anything unknown is ignored.
export function readMyRideFilters(params: URLSearchParams): { status?: RideStatus } {
  return { status: rideStatusSchema.options.find((s) => s === params.get('status') && s !== DEFAULT_TAB) }
}
