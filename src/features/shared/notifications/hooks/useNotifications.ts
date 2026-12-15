import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { listNotifications } from '../api/notificationsApi'
import type { ListNotificationsParams } from '../api/notificationsSchema'

// One page of the user's notifications, newest first.
export function useNotifications(params: ListNotificationsParams) {
  return useQuery({
    queryKey: QUERY_KEYS.notifications.list(params),
    queryFn: ({ signal }) => listNotifications(params, signal),
    placeholderData: keepPreviousData,
  })
}
