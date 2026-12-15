import { useQuery } from '@tanstack/react-query'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { getUnreadCount } from '../api/notificationsApi'

// The number on the bell badge.
export function useUnreadCount() {
  return useQuery({
    queryKey: QUERY_KEYS.notifications.unreadCount,
    queryFn: ({ signal }) => getUnreadCount(signal),
  })
}
