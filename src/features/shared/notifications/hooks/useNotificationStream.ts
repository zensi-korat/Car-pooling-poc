import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { QUERY_KEYS } from '@/constants/queryKeys'
import { getUnreadCount, openNotificationStream } from '../api/notificationsApi'

const RECONNECT_DELAY = 5000 // same as the server's `retry: 5000`

// Keeps one live stream open per tab and refreshes the list and badge whenever the server pushes.
export function useNotificationStream() {
  const queryClient = useQueryClient()

  useEffect(() => {
    let source: EventSource | undefined
    let timer: ReturnType<typeof setTimeout> | undefined
    let stopped = false

    const refresh = () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.notifications.all })

    function connect() {
      source = openNotificationStream()
      // The server replays nothing, so catch up on what arrived while we were disconnected.
      source.onopen = refresh
      source.addEventListener('notification', refresh)
      // Reconnecting would kick out another tab, which would kick out another…
      source.addEventListener('evicted', () => source?.close())
      source.onerror = () => {
        // CONNECTING: the line dropped and EventSource retries by itself.
        // CLOSED: the server refused (usually 401, expired cookie) and EventSource gave up.
        if (source?.readyState === EventSource.CLOSED) timer = setTimeout(reconnect, RECONNECT_DELAY)
      }
    }

    async function reconnect() {
      // Any api() call refreshes an expired session (or logs out if it can't), so the next stream gets a fresh cookie.
      await getUnreadCount().catch(() => undefined)
      if (!stopped) connect()
    }

    connect()

    return () => {
      stopped = true
      clearTimeout(timer)
      source?.close()
    }
  }, [queryClient])
}
