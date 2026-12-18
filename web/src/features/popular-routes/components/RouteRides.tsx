import { ArrowRight, Car, LogIn } from 'lucide-react'

import { SectionHeading } from '@/components/SectionHeading'
import { Button } from '@/components/ui/button'
import { APP_URLS } from '@/constants/routes'
import { PublicRideCard } from '@/features/shared/rides/components/PublicRideCard'

import type { PopularRouteDetail } from '../api/popularRoutesSchema'

export function RouteRides({ route }: Readonly<{ route: PopularRouteDetail }>) {
  return (
    <section className="mx-auto grid w-full max-w-6xl gap-12 px-4 py-24 lg:grid-cols-[1fr_1.6fr]">
      <div className="flex flex-col items-start gap-6 lg:sticky lg:top-32 lg:self-start">
        <SectionHeading eyebrow="Next rides" title={`Leaving soon for ${route.toLabel}.`} />
        {route.rides.length > 0 && (
          <>
            <p className="text-lg text-muted-foreground">
              Showing {route.rides.length} of {route.upcomingRides}. Log in to see every ride and book your seat.
            </p>
            <Button asChild size="lg">
              <a href={APP_URLS.login}>
                <LogIn data-icon="inline-start" />
                Log in to book
              </a>
            </Button>
          </>
        )}
      </div>
      {route.rides.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {route.rides.map((ride) => (
            <PublicRideCard key={ride.id} ride={ride} />
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-start gap-6 rounded-3xl border border-dashed bg-card p-10">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Car className="size-6" />
          </span>
          <div className="flex flex-col gap-2">
            <h3 className="text-2xl font-semibold">No rides on this route right now</h3>
            <p className="text-lg text-muted-foreground">
              Check back soon. Driving from {route.fromLabel} to {route.toLabel}? Offer your empty seats.
            </p>
          </div>
          <Button asChild size="lg">
            <a href={APP_URLS.offerRide}>
              Offer a ride
              <ArrowRight data-icon="inline-end" />
            </a>
          </Button>
        </div>
      )}
    </section>
  )
}
