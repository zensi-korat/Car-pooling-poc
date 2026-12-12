import { skipToken, useQuery } from '@tanstack/react-query'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { getRoadRoute } from '../api/placesApi'
import type { LatLng } from '@/features/shared/map/map'

// undefined = no route to draw: skipToken tells TanStack Query not to fetch.
export function useRoadRoute(points: LatLng[] | undefined) {
  return useQuery({
    queryKey: QUERY_KEYS.roadRoute(points),
    queryFn: points ? ({ signal }) => getRoadRoute(points, signal) : skipToken,
    staleTime: Infinity, // roads don't move: the same points never need a second request
  })
}
