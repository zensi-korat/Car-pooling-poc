import type { PublicRide } from '@/features/shared/rides/api/publicRideSchema'

import type { PopularRoute, PopularRouteDetail } from './popularRoutesSchema'

// Stand-in for GET /api/public/routes and /api/public/routes/{slug} until the backend has them.
export const popularRoutesMock: PopularRoute[] = [
  { slug: 'ahmedabad-to-vadodara', fromLabel: 'Ahmedabad', toLabel: 'Vadodara', upcomingRides: 12, lowestPrice: '150' },
  { slug: 'mumbai-to-pune', fromLabel: 'Mumbai', toLabel: 'Pune', upcomingRides: 23, lowestPrice: '250' },
  { slug: 'delhi-to-jaipur', fromLabel: 'Delhi', toLabel: 'Jaipur', upcomingRides: 9, lowestPrice: '400' },
  { slug: 'bengaluru-to-mysuru', fromLabel: 'Bengaluru', toLabel: 'Mysuru', upcomingRides: 15, lowestPrice: '220' },
  { slug: 'surat-to-mumbai', fromLabel: 'Surat', toLabel: 'Mumbai', upcomingRides: 6, lowestPrice: '450' },
  { slug: 'chennai-to-puducherry', fromLabel: 'Chennai', toLabel: 'Puducherry', upcomingRides: 7, lowestPrice: '300' },
  {
    slug: 'hyderabad-to-vijayawada',
    fromLabel: 'Hyderabad',
    toLabel: 'Vijayawada',
    upcomingRides: 4,
    lowestPrice: '480',
  },
  { slug: 'kochi-to-munnar', fromLabel: 'Kochi', toLabel: 'Munnar', upcomingRides: 0, lowestPrice: null },
]

const DRIVERS = ['Ravi', 'Priya', 'Arjun', 'Meera', 'Karan']

// Five rides a day apart from 20 Dec 2026, 7:30 am IST, cheapest first is not guaranteed: like the real search.
function mockRides({ slug, fromLabel, toLabel, upcomingRides, lowestPrice }: PopularRoute): PublicRide[] {
  if (!lowestPrice) return []
  return Array.from({ length: Math.min(upcomingRides, 5) }, (_, index) => ({
    id: `${slug}-${index + 1}`,
    departureTime: new Date(Date.UTC(2026, 11, 20 + index, 2 + (index % 3) * 3, 0)).toISOString(),
    originLabel: fromLabel,
    destLabel: toLabel,
    fromStop: { position: 0, label: fromLabel },
    toStop: { position: 1, label: toLabel },
    pickupDistanceKm: 0.5 + index * 0.4,
    dropDistanceKm: 1.2 + index * 0.3,
    unitPrice: String(Number(lowestPrice) + index * 25),
    seatsFree: 1 + (index % 3),
    driverFirstName: DRIVERS[index],
  }))
}

export const popularRouteDetailsMock: PopularRouteDetail[] = popularRoutesMock.map((route) => ({
  ...route,
  rides: mockRides(route),
}))
