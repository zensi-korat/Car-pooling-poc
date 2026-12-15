import { z } from 'zod'

export const notificationTypeSchema = z.enum([
  'BOOKING_CONFIRMED',
  'BOOKING_RECEIVED',
  'BOOKING_CANCELLED',
  'RIDE_CANCELLED',
  'RIDE_COMPLETED',
  'VEHICLE_REVIEWED',
])
export type NotificationType = z.infer<typeof notificationTypeSchema>

// One in-app notification. Only ever the logged-in user's own.
export const notificationSchema = z.object({
  id: z.string(),
  type: notificationTypeSchema,
  title: z.string(),
  body: z.string(),
  link: z.string(), // in-app path the notification points at, e.g. a booking or ride page
  createdAt: z.string(),
  readAt: z.string().nullable(), // null while unread
})
export type Notification = z.infer<typeof notificationSchema>

// Query parameters of GET /api/notifications. Paging only, no filters.
export type ListNotificationsParams = {
  page?: number
  pageSize?: number // max 50
}

// GET /api/notifications/unread-count
export const unreadCountSchema = z.object({ count: z.number() })

// POST /api/notifications/read-all: how many were newly marked read.
export const readAllSchema = z.object({ updated: z.number() })
