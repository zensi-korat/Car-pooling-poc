import { useState } from 'react'
import { Ban, Car, Phone, Ticket } from 'lucide-react'
import { BookingStatusBadge } from '@/components/badges'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { DepartureTime, InfoTile } from '@/components/page'
import { FromTo, PartOfRide, RouteLine } from '@/components/route'
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import type { RideStatus } from '@/features/shared/rides/api/rideSchema'
import { isBeforeDepartureDay } from '@/lib/dates'
import { formatDateTime, formatFare } from '@/lib/format'
import type { RiderBooking } from '../api/bookingsSchema'
import { useCancelBooking } from '../hooks/useCancelBooking'

const RIDE_HINTS: Record<RideStatus, string | undefined> = {
  SCHEDULED: undefined,
  COMPLETED: 'Trip completed.',
  CANCELLED: 'The driver cancelled this ride.',
}

export function MyBookingsList({ bookings }: Readonly<{ bookings: RiderBooking[] | undefined }>) {
  // Read once when the page opens: decides which bookings can still be cancelled.
  const [now] = useState(() => new Date())

  if (!bookings) {
    return (
      <div className="grid gap-4 xl:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-64 rounded-xl" />
        ))}
      </div>
    )
  }

  if (bookings.length === 0) {
    return (
      <Empty className="rounded-xl border border-dashed bg-card">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Ticket />
          </EmptyMedia>
          <EmptyTitle>No bookings yet</EmptyTitle>
          <EmptyDescription>Seats you book on a ride will show up here.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      {bookings.map((booking) => (
        <BookingCard key={booking.id} booking={booking} now={now} />
      ))}
    </div>
  )
}

function BookingCard({ booking, now }: Readonly<{ booking: RiderBooking; now: Date }>) {
  const { ride, vehicle, driverContact } = booking
  const isOpen = booking.status === 'CONFIRMED' && ride.status === 'SCHEDULED'
  const canCancel = isOpen && isBeforeDepartureDay(ride.departureTime, now)
  const isPartOfRide = booking.fromLabel !== ride.originLabel || booking.toLabel !== ride.destLabel

  let hint = RIDE_HINTS[ride.status]
  if (isOpen && !canCancel) hint = 'Departs today, so it can no longer be cancelled.'

  return (
    <Card className="rounded-xl">
      <CardHeader>
        <CardTitle>
          <DepartureTime iso={ride.departureTime} />
        </CardTitle>
        {hint && <CardDescription>{hint}</CardDescription>}
        <CardAction>
          <BookingStatusBadge status={booking.status} />
        </CardAction>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-3">
            <RouteLine from={booking.fromLabel} to={booking.toLabel} />
            {isPartOfRide && <PartOfRide from={ride.originLabel} to={ride.destLabel} />}
          </div>
          <div className="flex shrink-0 flex-col items-end gap-0.5">
            <span className="text-xs text-muted-foreground">Total</span>
            <span className="text-2xl font-extrabold tracking-tight tabular-nums">{formatFare(booking.price)}</span>
            <span className="text-sm font-medium tabular-nums">
              {booking.seats} {booking.seats === 1 ? 'seat' : 'seats'} · {formatFare(booking.unitPrice)} each
            </span>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <InfoTile Icon={Car} label="Vehicle">
            {vehicle ? (
              <>
                <span className="truncate font-medium">
                  {vehicle.make} {vehicle.model}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {vehicle.plate} · {vehicle.colour}
                </span>
              </>
            ) : (
              <span className="text-muted-foreground">Not available</span>
            )}
          </InfoTile>

          <InfoTile Icon={Phone} label="Driver">
            {driverContact ? (
              <>
                <span className="truncate font-medium">{driverContact.name}</span>
                <a href={`tel:${driverContact.phone}`} className="truncate text-xs text-muted-foreground underline">
                  {driverContact.phone}
                </a>
              </>
            ) : (
              <span className="text-muted-foreground">Shared once the booking is confirmed</span>
            )}
          </InfoTile>
        </div>
      </CardContent>

      {canCancel && (
        <CardFooter className="justify-end border-t-0 bg-transparent">
          <CancelBookingButton booking={booking} />
        </CardFooter>
      )}
    </Card>
  )
}

function CancelBookingButton({ booking }: Readonly<{ booking: RiderBooking }>) {
  const cancel = useCancelBooking()
  const { ride } = booking

  return (
    <ConfirmDialog
      Icon={Ban}
      variant="destructive"
      label="Cancel booking"
      title="Cancel this booking?"
      description={
        <>
          <FromTo from={booking.fromLabel} to={booking.toLabel} /> on {formatDateTime(ride.departureTime)}. Your seats
          go back to the ride. This can&apos;t be undone.
        </>
      }
      dismissLabel="Keep booking"
      mutation={cancel}
      onConfirm={(close) => cancel.mutate(booking.id, { onSuccess: () => close('Booking cancelled') })}
    />
  )
}
