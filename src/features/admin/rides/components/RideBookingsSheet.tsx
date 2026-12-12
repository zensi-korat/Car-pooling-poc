import { useState, type ReactNode } from 'react'
import { CalendarClock, Phone, UserRound, Users } from 'lucide-react'
import { BookingStatusBadge, RideStatusBadge } from '@/components/badges'
import { FormAlert } from '@/components/form'
import { InfoTile } from '@/components/page'
import { BookedStretch, RouteLine } from '@/components/route'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDateTime, formatFare } from '@/lib/format'
import { initials } from '@/lib/text'
import { cn } from '@/lib/utils'
import type { AdminRide, AdminRideBooking } from '../api/ridesSchema'
import { useAdminRideBookings } from '../hooks/useAdminRideBookings'

export function RideBookingsSheet({ ride }: Readonly<{ ride: AdminRide }>) {
  const [open, setOpen] = useState(false)
  const { data, isError, error } = useAdminRideBookings(ride.id, open)

  let content: ReactNode
  if (isError) {
    content = <FormAlert>{error.message}</FormAlert>
  } else if (!data) {
    content = Array.from({ length: 3 }, (_, index) => <Skeleton key={index} className="h-20 rounded-xl" />)
  } else if (data.length === 0) {
    content = (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Users />
          </EmptyMedia>
          <EmptyTitle>No bookings</EmptyTitle>
          <EmptyDescription>Nobody has booked a seat on this ride.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  } else {
    // Confirmed riders first; the sort keeps the server's order (oldest first) otherwise.
    content = data
      .toSorted((a, b) => Number(a.status === 'CANCELLED') - Number(b.status === 'CANCELLED'))
      .map((booking) => <BookingRow key={booking.id} booking={booking} />)
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm">
          <Users data-icon="inline-start" />
          Riders
          <span className="text-muted-foreground tabular-nums">{ride.bookedCount}</span>
        </Button>
      </SheetTrigger>

      <SheetContent className="data-[side=right]:sm:max-w-lg">
        <SheetHeader className="gap-4 border-b">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <SheetTitle>Bookings</SheetTitle>
              <RideStatusBadge status={ride.status} />
            </div>
            <SheetDescription>
              {ride.bookedCount} of {ride.totalSeats} seats booked
            </SheetDescription>
          </div>

          <RouteLine from={ride.originLabel} to={ride.destLabel} />

          <div className="grid grid-cols-2 gap-2">
            <InfoTile Icon={CalendarClock} label="Departure">
              <span className="text-sm font-medium">{formatDateTime(ride.departureTime)}</span>
            </InfoTile>
            <InfoTile Icon={UserRound} label="Driver">
              <span className="truncate text-sm font-medium">{ride.driver.name}</span>
              <span className="truncate text-xs text-muted-foreground">{ride.driver.email}</span>
            </InfoTile>
          </div>
        </SheetHeader>
        <div className="flex flex-col gap-2 overflow-y-auto px-4 pb-4">{content}</div>
      </SheetContent>
    </Sheet>
  )
}

function BookingRow({ booking }: Readonly<{ booking: AdminRideBooking }>) {
  const cancelled = booking.status === 'CANCELLED'
  const { name, email, phone } = booking.rider

  return (
    <div className={cn('flex flex-col gap-3 rounded-xl border p-3', cancelled && 'bg-muted/50')}>
      <div className="flex items-start gap-3">
        <Avatar>
          <AvatarFallback>{initials(name)}</AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className={cn('truncate font-medium', cancelled && 'text-muted-foreground')}>{name}</span>
          <span className="truncate text-xs text-muted-foreground">{email}</span>
          <a href={`tel:${phone}`} className="flex w-fit items-center gap-1 text-xs hover:underline">
            <Phone className="size-3" />
            {phone}
          </a>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          {!cancelled && <span className="font-semibold tabular-nums">{formatFare(booking.price)}</span>}
          <BookingStatusBadge status={booking.status} />
        </div>
      </div>

      <BookedStretch from={booking.fromLabel} to={booking.toLabel} seats={booking.seats} />

      <span className="text-xs text-muted-foreground">
        {cancelled && booking.cancelledAt
          ? `Cancelled ${formatDateTime(booking.cancelledAt)}`
          : `Booked ${formatDateTime(booking.createdAt)}`}
      </span>
    </div>
  )
}
