import { CalendarClock, MapPin, Milestone, SearchX, Ticket, Users } from 'lucide-react'
import type { ReactNode } from 'react'
import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { DepartureTime, InfoTile } from '@/components/page'
import { PartOfRide, RouteLine } from '@/components/route'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { ROUTES } from '@/constants/routes'
import { kmBetween } from '@/features/shared/map/map'
import { useRoadRoute } from '@/features/shared/places/hooks/useRoadRoute'
import { formatDay, formatFare, formatKm, formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { SearchRide } from '../api/ridesSchema'
import { useBookRide } from '../hooks/useBookRide'
import { routePoints, toBookRideBody } from '../rides'

// Before the first search.
export function StartSearch() {
  return (
    <Empty className="rounded-xl border border-dashed bg-card">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Ticket />
        </EmptyMedia>
        <EmptyTitle>Where are you going?</EmptyTitle>
        <EmptyDescription>
          Choose where you start and where you're going to see the rides on that route.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

type SearchResultsProps = Readonly<{
  rides: SearchRide[] | undefined // undefined = still searching
  seats: number // how many seats the rider searched for, and books
  selectedId: string | null
  onSelect: (id: string) => void
}>

export function SearchResults({ rides, seats, selectedId, onSelect }: SearchResultsProps) {
  if (!rides) {
    return (
      <div className="grid gap-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-44 rounded-xl" />
        ))}
      </div>
    )
  }

  if (rides.length === 0) {
    return (
      <Empty className="rounded-xl border border-dashed bg-card">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SearchX />
          </EmptyMedia>
          <EmptyTitle>No rides found</EmptyTitle>
          <EmptyDescription>Try other dates, fewer free seats, or a bigger place nearby.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground">
        {rides.length} {rides.length === 1 ? 'ride' : 'rides'} found, nearest first.
      </p>
      <div className="grid gap-4">
        {rides.map((ride) => (
          <RideResultCard
            key={ride.id}
            ride={ride}
            seats={seats}
            isSelected={ride.id === selectedId}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  )
}

type RideResultCardProps = Readonly<{
  ride: SearchRide
  seats: number
  isSelected: boolean
  onSelect: (id: string) => void
}>

function RideResultCard({ ride, seats, isSelected, onSelect }: RideResultCardProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const { fromStop, toStop } = ride
  const via = (ride.stops ?? [])
    .filter((stop) => stop.position > fromStop.position && stop.position < toStop.position)
    .map((stop) => stop.label)
  const isPartOfRide = fromStop.label !== ride.originLabel || toStop.label !== ride.destLabel
  // Same points as the map, so both share one LocationIQ request.
  const roadRoute = useRoadRoute(isSelected ? routePoints(ride) : undefined)

  // Picked on the map: bring the card into view (no scroll when it is already visible).
  useEffect(() => {
    if (isSelected) cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [isSelected])

  return (
    <Card ref={cardRef} className={cn('rounded-xl', isSelected && 'ring-2 ring-primary')}>
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-4">
          <DepartureTime iso={ride.departureTime} />
          <div className="flex shrink-0 flex-col items-end gap-0.5">
            <span className="text-xs text-muted-foreground">Per seat</span>
            <span className="text-2xl font-extrabold tracking-tight tabular-nums">{formatFare(ride.unitPrice)}</span>
            {seats > 1 && (
              <span className="text-sm font-medium tabular-nums">
                {formatFare(totalFor(ride, seats))} for {seats} seats
              </span>
            )}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-[1fr_minmax(0,22rem)] sm:items-start">
          <div className="flex min-w-0 flex-col gap-3">
            <RouteLine
              from={fromStop.label}
              to={toStop.label}
              via={via}
              fromNote={<DistanceChip>{ride.pickupDistanceKm} km from your start</DistanceChip>}
              toNote={<DistanceChip>{ride.dropDistanceKm} km from your end</DistanceChip>}
            />
            {isPartOfRide && <PartOfRide from={ride.originLabel} to={ride.destLabel} />}
          </div>

          <div className="grid grid-cols-2 gap-3">
            {roadRoute.data && (
              <InfoTile Icon={Milestone} label="Distance">
                <span className="font-medium tabular-nums">
                  {formatKm(
                    isPartOfRide
                      ? kmBetween(roadRoute.data.legsKm, fromStop.position, toStop.position)
                      : roadRoute.data.km,
                  )}
                </span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {isPartOfRide ? `of the ${formatKm(roadRoute.data.km)} ride` : 'by road'}
                </span>
              </InfoTile>
            )}
            {/* Always the right column, even before the distance tile appears. */}
            <InfoTile Icon={Users} label="Seats" className="col-start-2 row-start-1">
              <span className="font-medium">{ride.seatsFree} free</span>
              <span className="text-xs text-muted-foreground">on your stretch</span>
            </InfoTile>
          </div>
        </div>
      </CardContent>

      <CardFooter className="justify-end border-t-0 bg-transparent">
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" aria-pressed={isSelected} onClick={() => onSelect(ride.id)}>
            <MapPin data-icon="inline-start" />
            {isSelected ? 'Hide route' : 'Show on map'}
          </Button>
          <BookRideButton ride={ride} seats={seats} via={via} />
        </div>
      </CardFooter>
    </Card>
  )
}

// How far a matched stop is from the place the rider searched for (straight line).
function DistanceChip({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <span className="mt-1 flex w-fit items-center gap-1 rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground tabular-nums">
      <MapPin className="size-3 shrink-0" />
      {children}
    </span>
  )
}

// The per-seat price is text ("380"), so multiply as numbers and hand formatFare text back.
function totalFor(ride: SearchRide, seats: number): string {
  return String(Number(ride.unitPrice) * seats)
}

type BookRideButtonProps = Readonly<{ ride: SearchRide; seats: number; via: string[] }>

function BookRideButton({ ride, seats, via }: BookRideButtonProps) {
  const bookRide = useBookRide()
  const navigate = useNavigate()
  const seatText = seats === 1 ? 'a seat' : `${seats} seats`

  return (
    <ConfirmDialog
      Icon={Ticket}
      variant="default"
      label={`Book ${seatText}`}
      title={`Book ${seatText} on this ride?`}
      description="The price is fixed once booked, and you get the driver's contact right after."
      dismissLabel="Not now"
      mutation={bookRide}
      onConfirm={(close) =>
        bookRide.mutate(
          { rideId: ride.id, body: toBookRideBody(ride, seats) },
          {
            onSuccess: () => {
              close(seats === 1 ? 'Seat booked' : 'Seats booked')
              navigate(ROUTES.rider.bookings)
            },
          },
        )
      }
    >
      <div className="flex flex-col rounded-xl border bg-muted/40 text-sm">
        <div className="flex flex-col gap-4 p-4">
          <RouteLine from={ride.fromStop.label} to={ride.toStop.label} via={via} />
          <span className="flex items-center gap-2 font-medium">
            <CalendarClock className="size-4 text-muted-foreground" />
            {formatDay(ride.departureTime)} · {formatTime(ride.departureTime)}
          </span>
        </div>
        <div className="flex flex-col gap-1.5 border-t p-4 tabular-nums">
          <div className="flex justify-between gap-4 text-muted-foreground">
            <span>
              {formatFare(ride.unitPrice)} × {seats} {seats === 1 ? 'seat' : 'seats'}
            </span>
            <span>{formatFare(totalFor(ride, seats))}</span>
          </div>
          <div className="flex items-baseline justify-between gap-4 font-semibold">
            <span>Total</span>
            <span className="text-xl tracking-tight">{formatFare(totalFor(ride, seats))}</span>
          </div>
        </div>
      </div>
    </ConfirmDialog>
  )
}
