import { useState } from 'react'
import { Bell, BellOff, CheckCheck, Loader2 } from 'lucide-react'
import { FormAlert } from '@/components/form'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { getErrorMessage } from '@/services/api'
import type { Notification } from '../api/notificationsSchema'
import { useMarkAllNotificationsRead } from '../hooks/useMarkAllNotificationsRead'
import { useMarkNotificationRead } from '../hooks/useMarkNotificationRead'
import { useNotifications } from '../hooks/useNotifications'
import { useNotificationStream } from '../hooks/useNotificationStream'
import { useUnreadCount } from '../hooks/useUnreadCount'

const LATEST = { page: 1, pageSize: 10 }

export function NotificationsBell() {
  const [open, setOpen] = useState(false)
  const { data: count = 0 } = useUnreadCount()
  const markRead = useMarkNotificationRead()
  const markAllRead = useMarkAllNotificationsRead()
  useNotificationStream()

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={`Notifications, ${count} unread`}>
          <Bell />
          {count > 0 && (
            <Badge className="absolute -top-1 -right-1 h-4 min-w-4 px-1 text-[10px] tabular-nums">
              {count > 9 ? '9+' : count}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between gap-2 border-b p-3">
          <PopoverHeader>
            <PopoverTitle>Notifications</PopoverTitle>
          </PopoverHeader>
          <Button
            variant="ghost"
            size="xs"
            disabled={count === 0 || markAllRead.isPending}
            onClick={() => markAllRead.mutate()}
          >
            {markAllRead.isPending ? (
              <Loader2 data-icon="inline-start" className="animate-spin" />
            ) : (
              <CheckCheck data-icon="inline-start" />
            )}
            Mark all as read
          </Button>
        </div>
        {markAllRead.isError && (
          <div className="p-2">
            <FormAlert>{getErrorMessage(markAllRead.error)}</FormAlert>
          </div>
        )}
        {/* Only fetched while the popover is open. */}
        {open && <NotificationList onMarkRead={(id) => markRead.mutate(id)} />}
      </PopoverContent>
    </Popover>
  )
}

function NotificationList({ onMarkRead }: Readonly<{ onMarkRead: (id: string) => void }>) {
  const { data, isPending, isError, error } = useNotifications(LATEST)

  if (isPending) {
    return (
      <div className="flex flex-col gap-2 p-3">
        <Skeleton className="h-12" />
        <Skeleton className="h-12" />
        <Skeleton className="h-12" />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="p-2">
        <FormAlert>{getErrorMessage(error)}</FormAlert>
      </div>
    )
  }

  if (data.items.length === 0) {
    return (
      <Empty className="p-6">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <BellOff />
          </EmptyMedia>
          <EmptyTitle>No notifications yet</EmptyTitle>
          <EmptyDescription>Booking and ride updates will show up here.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <ul className="flex max-h-96 flex-col overflow-y-auto p-1">
      {data.items.map((notification) => (
        <li key={notification.id}>
          <NotificationRow notification={notification} onMarkRead={onMarkRead} />
        </li>
      ))}
    </ul>
  )
}

type NotificationRowProps = Readonly<{ notification: Notification; onMarkRead: (id: string) => void }>

function NotificationRow({ notification, onMarkRead }: NotificationRowProps) {
  const unread = !notification.readAt

  return (
    <Button
      variant="ghost"
      className="h-auto w-full items-start justify-start gap-2 p-2 text-left font-normal whitespace-normal"
      onClick={() => {
        if (unread) onMarkRead(notification.id)
      }}
    >
      <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', unread ? 'bg-primary' : 'bg-transparent')} />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className={cn('text-sm', unread && 'font-semibold')}>{notification.title}</span>
        <span className="line-clamp-2 text-xs text-muted-foreground">{notification.body}</span>
        <span className="text-xs text-muted-foreground">{formatDateTime(notification.createdAt)}</span>
      </span>
    </Button>
  )
}
