import { useQuery } from '@tanstack/react-query'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { getRide } from '../api/ridesApi'

// Only fetched while the panel is open.
export function useAdminRide(rideId: string, enabled: boolean) {
  return useQuery({
    queryKey: QUERY_KEYS.admin.ride(rideId),
    queryFn: ({ signal }) => getRide(rideId, signal),
    enabled,
  })
}
