import { api, pageSchema, type Page } from '@/services/api'
import {
  notificationSchema,
  readAllSchema,
  unreadCountSchema,
  type ListNotificationsParams,
  type Notification,
} from './notificationsSchema'

const notificationsPageSchema = pageSchema(notificationSchema)

// GET /api/notifications?page=1&pageSize=20 → one page of the user's notifications, newest first.
// 400 invalid page/pageSize (max 50), 401 not logged in.
export function listNotifications(params: ListNotificationsParams, signal?: AbortSignal): Promise<Page<Notification>> {
  return api('/api/notifications', { params, signal, schema: notificationsPageSchema })
}

// GET /api/notifications/unread-count → { count } of the user's unread notifications. 401 not logged in.
export async function getUnreadCount(signal?: AbortSignal): Promise<number> {
  const { count } = await api('/api/notifications/unread-count', { signal, schema: unreadCountSchema })
  return count
}

// POST /api/notifications/{id}/read → 204, no body. Already read is also a 204.
// 400 id is not a uuid, 404 not this user's notification.
export async function markNotificationRead(id: string): Promise<void> {
  await api(`/api/notifications/${id}/read`, { method: 'POST' })
}

// POST /api/notifications/read-all → { updated }: how many were newly marked read. 401 not logged in.
export async function markAllNotificationsRead(): Promise<number> {
  const { updated } = await api('/api/notifications/read-all', { method: 'POST', schema: readAllSchema })
  return updated
}

// GET /api/notifications/stream → Server-Sent Events, kept open. `event: notification` (data = one Notification),
// `event: evicted` (a 6th tab took our place). 401 once the access cookie has expired.
// EventSource, not api(): it keeps the connection open and sends our cookies by itself.
export function openNotificationStream(): EventSource {
  return new EventSource('/api/notifications/stream')
}
