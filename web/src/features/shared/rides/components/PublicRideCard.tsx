import { ArrowRight } from 'lucide-react'

import { Badge } from '@/components/ui/badge'

import type { PublicRide } from '../api/publicRideSchema'
import { formatDeparture, formatPrice } from '../rides'

export function PublicRideCard({ ride }: Readonly<{ ride: PublicRide }>) {
  const { day, time } = formatDeparture(ride.departureTime)
  return (
    <li className="flex flex-col gap-4 rounded-2xl border bg-card p-5 transition-shadow hover:shadow-md sm:flex-row sm:items-center sm:gap-8">
      <div className="flex items-baseline gap-2 sm:w-28 sm:flex-col sm:gap-0">
        <span className="text-2xl font-bold tracking-tight">{time}</span>
        <span className="text-sm text-muted-foreground">{day}</span>
      </div>
      <div className="flex flex-1 flex-col gap-2">
        <span className="flex items-center gap-2 font-semibold">
          {ride.fromStop.label}
          <ArrowRight className="size-4 text-primary" />
          {ride.toStop.label}
        </span>
        <span className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
            {ride.driverFirstName[0]}
          </span>
          {ride.driverFirstName}
        </span>
      </div>
      <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-1">
        <span className="text-2xl font-bold tracking-tight">
          {formatPrice(ride.unitPrice)}
          <span className="text-sm font-normal text-muted-foreground"> / seat</span>
        </span>
        <Badge variant="secondary">
          {ride.seatsFree} {ride.seatsFree === 1 ? 'seat' : 'seats'} left
        </Badge>
      </div>
    </li>
  )
}
