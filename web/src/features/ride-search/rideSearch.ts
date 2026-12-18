import type { SearchRidesParams } from './api/rideSearchSchema'

export type City = Readonly<{ slug: string; label: string; lat: number; lng: number }>

// The places the public search offers. The backend matches by coordinates (stops near these city centres).
export const CITIES: City[] = [
  { slug: 'ahmedabad', label: 'Ahmedabad', lat: 23.0225, lng: 72.5714 },
  { slug: 'anand', label: 'Anand', lat: 22.5645, lng: 72.9289 },
  { slug: 'bengaluru', label: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
  { slug: 'chennai', label: 'Chennai', lat: 13.0827, lng: 80.2707 },
  { slug: 'delhi', label: 'Delhi', lat: 28.6139, lng: 77.209 },
  { slug: 'hyderabad', label: 'Hyderabad', lat: 17.385, lng: 78.4867 },
  { slug: 'jaipur', label: 'Jaipur', lat: 26.9124, lng: 75.7873 },
  { slug: 'kochi', label: 'Kochi', lat: 9.9312, lng: 76.2673 },
  { slug: 'mumbai', label: 'Mumbai', lat: 19.076, lng: 72.8777 },
  { slug: 'munnar', label: 'Munnar', lat: 10.0889, lng: 77.0595 },
  { slug: 'mysuru', label: 'Mysuru', lat: 12.2958, lng: 76.6394 },
  { slug: 'nadiad', label: 'Nadiad', lat: 22.6916, lng: 72.8634 },
  { slug: 'puducherry', label: 'Puducherry', lat: 11.9416, lng: 79.8083 },
  { slug: 'pune', label: 'Pune', lat: 18.5204, lng: 73.8567 },
  { slug: 'surat', label: 'Surat', lat: 21.1702, lng: 72.8311 },
  { slug: 'vadodara', label: 'Vadodara', lat: 22.3072, lng: 73.1812 },
  { slug: 'vijayawada', label: 'Vijayawada', lat: 16.5062, lng: 80.648 },
]

export const SEAT_OPTIONS = [1, 2, 3, 4] as const

export type RideSearch = Readonly<{ from?: City; to?: City; date?: string; seats: number }>
export type CompleteRideSearch = Readonly<{ from: City; to: City; date?: string; seats: number }>

type SearchParams = Record<string, string | string[] | undefined>

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

// "2026-12-20" → true. "2026-02-31" → false (JavaScript would quietly turn it into 3 March).
function isCalendarDay(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

// The URL (?from=ahmedabad&to=vadodara&date=2026-12-20&seats=2) read safely: unknown values become undefined,
// and seats falls back to 1.
export function readRideSearch(searchParams: SearchParams): RideSearch {
  const from = CITIES.find((city) => city.slug === first(searchParams.from))
  const to = CITIES.find((city) => city.slug === first(searchParams.to))
  const rawDate = first(searchParams.date)
  const date = rawDate && isCalendarDay(rawDate) ? rawDate : undefined
  const seats = Number(first(searchParams.seats))
  return { from, to, date, seats: SEAT_OPTIONS.some((option) => option === seats) ? seats : 1 }
}

// A complete search → the request params. A date means that whole day in India (IST, UTC+5:30).
export function toSearchRidesParams({ from, to, date, seats }: CompleteRideSearch): SearchRidesParams {
  return {
    originLat: from.lat,
    originLng: from.lng,
    destLat: to.lat,
    destLng: to.lng,
    ...(date && {
      earliestDeparture: new Date(`${date}T00:00:00+05:30`).toISOString(),
      latestDeparture: new Date(`${date}T23:59:59+05:30`).toISOString(),
    }),
    seats,
  }
}
