import { useState } from 'react'
import { ArrowRight, Ban, Car, CircleCheck, IndianRupee, Pencil, Route, Users, type LucideIcon } from 'lucide-react'
import { generatePath, Link } from 'react-router'
import { RideStatusBadge } from '@/components/badges'
import { DepartureTime, InfoTile } from '@/components/page'
import { RouteLine } from '@/components/route'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ROUTES } from '@/constants/routes'
import type { Ride, RideStatus } from '@/features/shared/rides/api/rideSchema'
import { formatFare } from '@/lib/format'
import { fareRows, getRideActions, ridesForTab, type FareRow } from '../rides'
import { CancelRideButton, CompleteRideButton } from './RideActions'
import { RideBookingsSheet } from './RideBookingsSheet'

type Tab = { status: RideStatus; label: string; Icon: LucideIcon; emptyTitle: string; emptyText: string }

const TABS: Tab[] = [
  {
    status: 'SCHEDULED',
    label: 'Upcoming',
    Icon: Route,
    emptyTitle: 'No upcoming rides',
    emptyText: 'Rides you post will show up here.',
  },
  {
    status: 'COMPLETED',
    label: 'Completed',
    Icon: CircleCheck,
    emptyTitle: 'No completed rides yet',
    emptyText: 'Finished trips will be listed here.',
  },
  {
    status: 'CANCELLED',
    label: 'Cancelled',
    Icon: Ban,
    emptyTitle: 'No cancelled rides',
    emptyText: 'Rides you cancel will be listed here.',
  },
]

type MyRidesListProps = Readonly<{
  rides: Ride[] | undefined
  status: RideStatus
  onStatusChange: (status: RideStatus) => void
}>

export function MyRidesList({ rides, status, onStatusChange }: MyRidesListProps) {
  // Read once when the page opens: decides which actions each ride offers.
  const [now] = useState(() => new Date())

  function handleTabChange(value: string) {
    const tab = TABS.find((t) => t.status === value)
    if (tab) onStatusChange(tab.status)
  }

  return (
    <Tabs value={status} onValueChange={handleTabChange} className="gap-4">
      <TabsList>
        {TABS.map((tab) => (
          <TabsTrigger key={tab.status} value={tab.status} className="px-3">
            {tab.label}
            {rides && (
              <span className="rounded-full bg-muted px-1.5 text-xs text-muted-foreground tabular-nums">
                {rides.filter((ride) => ride.status === tab.status).length}
              </span>
            )}
          </TabsTrigger>
        ))}
      </TabsList>

      {TABS.map((tab) => (
        <TabsContent key={tab.status} value={tab.status}>
          <RideCards rides={rides && ridesForTab(rides, tab.status)} tab={tab} now={now} />
        </TabsContent>
      ))}
    </Tabs>
  )
}

function RideCards({ rides, tab, now }: Readonly<{ rides: Ride[] | undefined; tab: Tab; now: Date }>) {
  if (!rides) {
    return (
      <div className="grid gap-4 xl:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-72 rounded-xl" />
        ))}
      </div>
    )
  }

  if (rides.length === 0) {
    return (
      <Empty className="rounded-xl border border-dashed bg-card">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <tab.Icon />
          </EmptyMedia>
          <EmptyTitle>{tab.emptyTitle}</EmptyTitle>
          <EmptyDescription>{tab.emptyText}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      {rides.map((ride) => (
        <RideCard key={ride.id} ride={ride} now={now} />
      ))}
    </div>
  )
}

function RideCard({ ride, now }: Readonly<{ ride: Ride; now: Date }>) {
  const { canEdit, canCancel, canComplete } = getRideActions(ride, now)
  // Seats taken on the busiest leg: riders on stretches that don't overlap share a seat.
  const taken = ride.totalSeats - ride.seatsAvailable
  const via = ride.stops?.slice(1, -1).map((stop) => stop.label) ?? []
  const fares = via.length > 0 ? fareRows(ride) : []

  let hint: string | undefined
  if (canComplete) hint = 'Departed. Mark it completed once the trip is over.'
  else if (ride.status === 'SCHEDULED' && !canCancel) hint = 'Departs today, so it can no longer be cancelled.'

  return (
    <Card className="rounded-xl">
      <CardHeader>
        <CardTitle>
          <DepartureTime iso={ride.departureTime} />
        </CardTitle>
        {hint && <CardDescription>{hint}</CardDescription>}
        <CardAction>
          <RideStatusBadge status={ride.status} />
        </CardAction>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-4">
        <div className="flex items-start justify-between gap-4">
          <RouteLine from={ride.originLabel} to={ride.destLabel} via={via} />
          <div className="flex shrink-0 flex-col items-end">
            <span className="text-xs text-muted-foreground">Full trip · per seat</span>
            <span className="text-2xl font-extrabold tracking-tight tabular-nums">
              {formatFare(ride.estimatedCost)}
            </span>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <InfoTile Icon={Car} label="Vehicle">
            {ride.vehicle ? (
              <>
                <span className="truncate font-medium">
                  {ride.vehicle.make} {ride.vehicle.model}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {ride.vehicle.plate} · {ride.vehicle.colour}
                </span>
              </>
            ) : (
              <span className="text-muted-foreground">Not available</span>
            )}
          </InfoTile>

          <InfoTile Icon={Users} label="Seats">
            <span className="font-medium">
              {ride.seatsAvailable} of {ride.totalSeats} free
            </span>
            {via.length > 0 && <span className="text-xs text-muted-foreground">on the busiest leg</span>}
            <Progress value={(taken / ride.totalSeats) * 100} aria-label="Seats taken" className="mt-1.5" />
          </InfoTile>
        </div>
      </CardContent>

      <CardFooter className="flex-wrap justify-end gap-2 border-t-0 bg-transparent">
        {fares.length > 0 && <FaresPopover fares={fares} />}
        <RideBookingsSheet ride={ride} canCancelBookings={canCancel} />
        {canEdit && (
          <Button variant="outline" size="sm" asChild>
            <Link to={generatePath(ROUTES.driver.editRide, { id: ride.id })}>
              <Pencil data-icon="inline-start" />
              Edit
            </Link>
          </Button>
        )}
        {canComplete && <CompleteRideButton ride={ride} />}
        {canCancel && <CancelRideButton ride={ride} />}
      </CardFooter>
    </Card>
  )
}

function FaresPopover({ fares }: Readonly<{ fares: FareRow[] }>) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm">
          <IndianRupee data-icon="inline-start" />
          Fares
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80">
        <PopoverHeader>
          <PopoverTitle>Fares per seat</PopoverTitle>
          <PopoverDescription>What a rider pays between any two stops.</PopoverDescription>
        </PopoverHeader>
        <ul className="flex flex-col gap-1.5">
          {fares.map((fare) => (
            <li key={`${fare.from}-${fare.to}`} className="flex items-baseline justify-between gap-3">
              <span className="flex min-w-0 flex-wrap items-center gap-1.5">
                {fare.from}
                <ArrowRight className="size-3.5 text-muted-foreground" />
                {fare.to}
              </span>
              <span className="shrink-0 font-medium tabular-nums">{formatFare(fare.price)}</span>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  )
}
