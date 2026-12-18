import { ArrowRight, LogIn, SearchX } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { APP_URLS } from '@/constants/routes'
import { PublicRideCard } from '@/features/shared/rides/components/PublicRideCard'
import { formatDeparture } from '@/features/shared/rides/rides'

import { searchPublicRides } from '../api/rideSearchApi'
import { toSearchRidesParams, type CompleteRideSearch } from '../rideSearch'

export async function RideMatches({ search }: Readonly<{ search: CompleteRideSearch }>) {
  const { total, items } = await searchPublicRides(toSearchRidesParams(search))
  const day = search.date && formatDeparture(new Date(`${search.date}T12:00:00+05:30`).toISOString()).day

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="flex flex-wrap items-center gap-2 text-3xl font-bold tracking-tight">
          {search.from.label}
          <ArrowRight className="size-6 text-primary" />
          {search.to.label}
        </h2>
        <p className="text-muted-foreground">
          {total === 1 ? '1 ride' : `${total} rides`}
          {day ? ` on ${day}` : ' coming up'} · {search.seats} {search.seats === 1 ? 'seat' : 'seats'}
        </p>
      </div>
      {items.length > 0 ? (
        <>
          <ul className="flex flex-col gap-3">
            {items.map((ride) => (
              <PublicRideCard key={ride.id} ride={ride} />
            ))}
          </ul>
          <div className="flex flex-col items-start gap-4 rounded-2xl bg-secondary p-6 text-secondary-foreground sm:flex-row sm:items-center sm:justify-between">
            <p className="font-medium">
              {total > items.length
                ? `Showing ${items.length} of ${total} rides. Log in to see them all and book a seat.`
                : 'Log in to book a seat on one of these rides.'}
            </p>
            <Button asChild size="lg">
              <a href={APP_URLS.login}>
                <LogIn data-icon="inline-start" />
                Log in to book
              </a>
            </Button>
          </div>
        </>
      ) : (
        <div className="flex flex-col items-start gap-6 rounded-3xl border border-dashed bg-card p-10">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <SearchX className="size-6" />
          </span>
          <div className="flex flex-col gap-2">
            <h3 className="text-2xl font-semibold">No rides match yet</h3>
            <p className="text-lg text-muted-foreground">
              Try another day or fewer seats. Driving this way yourself? Offer your empty seats.
            </p>
          </div>
          <Button asChild size="lg" variant="outline">
            <a href={APP_URLS.offerRide}>
              Offer a ride
              <ArrowRight data-icon="inline-end" />
            </a>
          </Button>
        </div>
      )}
    </div>
  )
}
