import { useMutation, useQueryClient } from '@tanstack/react-query'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { bookRide } from '../api/ridesApi'
import type { BookRideBody } from '../api/ridesSchema'

// QUERY_KEYS.rider.all covers both the search results (fewer seats free) and My Bookings (the new booking).
export function useBookRide() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ rideId, body }: { rideId: string; body: BookRideBody }) => bookRide(rideId, body),
    onSettled: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.rider.all }),
  })
}
