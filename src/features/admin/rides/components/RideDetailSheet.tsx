import { useState, type ReactNode } from 'react'
import { CalendarClock, Phone, UserRound, Users } from 'lucide-react'
import { BookingStatusBadge, RideStatusBadge } from '@/components/badges'
import { FormAlert } from '@/components/form'
import { InfoTile } from '@/components/page'
import { BookedStretch, FromTo, RouteLine } from '@/components/route'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Progress } from '@/components/ui/progress'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDateTime, formatFare } from '@/lib/format'
import { initials } from '@/lib/text'
import { cn } from '@/lib/utils'
import { getErrorMessage } from '@/services/api'
import type { AdminRide, AdminRideBooking, AdminRideDetail, RideLeg } from '../api/ridesSchema'
import { useAdminRide } from '../hooks/useAdminRide'

// The header comes from the table row, so it shows at once; the rest waits for GET /api/admin/rides/{id}.
export function RideDetailSheet({ ride }: Readonly<{ ride: AdminRide }>) {
  const [open, setOpen] = useState(false)
  const { data, isError, error } = useAdminRide(ride.id, open)

  let content: ReactNode
  if (isError) {
    content = <FormAlert>{getErrorMessage(error)}</FormAlert>
  } else if (data) {
    content = <RideDetails ride={data} />
  } else {
    content = Array.from({ length: 3 }, (_, index) => <Skeleton key={index} className="h-20 rounded-xl" />)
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
              <SheetTitle>Ride details</SheetTitle>
              <RideStatusBadge status={ride.status} />
            </div>
            <SheetDescription>
              {ride.bookedCount} of {ride.totalSeats} seats booked
            </SheetDescription>
          </div>

          <RouteLine
            from={ride.originLabel}
            to={ride.destLabel}
            via={data?.legs.slice(1).map((leg) => leg.fromLabel)}
          />

          <div className="grid grid-cols-2 gap-2">
            <InfoTile Icon={CalendarClock} label="Departure">
              <span className="text-sm font-medium">{formatDateTime(ride.departureTime)}</span>
            </InfoTile>
            <InfoTile Icon={UserRound} label="Driver">
              <span className="truncate text-sm font-medium">{ride.driver.name}</span>
              <span className="truncate text-xs text-muted-foreground">{ride.driver.email}</span>
              {data && <PhoneLink phone={data.driver.phone} />}
            </InfoTile>
          </div>
        </SheetHeader>
        <div className="flex flex-col gap-6 overflow-y-auto px-4 pb-4">{content}</div>
      </SheetContent>
    </Sheet>
  )
}

function RideDetails({ ride }: Readonly<{ ride: AdminRideDetail }>) {
  // Confirmed riders first; the sort keeps the server's order (oldest first) otherwise.
  const bookings = ride.bookings.toSorted((a, b) => Number(a.status === 'CANCELLED') - Number(b.status === 'CANCELLED'))

  return (
    <>
      {ride.legs.length > 1 && (
        <section className="flex flex-col gap-3">
          <h3 className="text-sm font-medium">Seats per stretch</h3>
          {ride.legs.map((leg) => (
            <LegRow key={`${leg.fromLabel}-${leg.toLabel}`} leg={leg} />
          ))}
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">Bookings ({bookings.length})</h3>
        {bookings.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Users />
              </EmptyMedia>
              <EmptyTitle>No bookings</EmptyTitle>
              <EmptyDescription>Nobody has booked a seat on this ride.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          bookings.map((booking) => <BookingRow key={booking.id} booking={booking} />)
        )}
      </section>
    </>
  )
}

function LegRow({ leg }: Readonly<{ leg: RideLeg }>) {
  const seats = leg.seatsBooked + leg.seatsFree

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="min-w-0 truncate">
          <FromTo from={leg.fromLabel} to={leg.toLabel} />
        </span>
        <span className="shrink-0 text-muted-foreground tabular-nums">
          {leg.seatsBooked} booked · {leg.seatsFree} free
        </span>
      </div>
      <Progress value={seats ? (leg.seatsBooked / seats) * 100 : 0} aria-label="Seats booked" />
    </div>
  )
}

function PhoneLink({ phone }: Readonly<{ phone: string }>) {
  return (
    <a href={`tel:${phone}`} className="flex w-fit items-center gap-1 text-xs hover:underline">
      <Phone className="size-3" />
      {phone}
    </a>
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
          <PhoneLink phone={phone} />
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
