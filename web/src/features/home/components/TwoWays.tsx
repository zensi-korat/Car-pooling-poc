import { ArrowRight, Car, Check, Search } from 'lucide-react'
import Link from 'next/link'

import { Reveal } from '@/components/motion'
import { SectionHeading } from '@/components/SectionHeading'
import { Button } from '@/components/ui/button'
import { APP_URLS, ROUTES } from '@/constants/routes'

const RIDER_POINTS = [
  'Search by your start and end point',
  'Book from any stop on the route',
  'Pay only for your stretch',
]
const DRIVER_POINTS = ['Post your route, time and stops', 'Set your stops and seat price', 'Cover your fuel costs']

export function TwoWays() {
  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 py-24">
      <SectionHeading eyebrow="Two ways to Pool" title="Take a seat, or offer one." />
      <Reveal className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-8 rounded-3xl bg-card p-8 ring-1 ring-foreground/10 sm:p-10">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Search className="size-6" />
          </span>
          <div className="flex flex-col gap-3">
            <h3 className="text-3xl font-bold tracking-tight">Need a ride?</h3>
            <p className="text-lg text-muted-foreground">Find drivers already going your way.</p>
          </div>
          <ul className="flex flex-col gap-3">
            {RIDER_POINTS.map((point) => (
              <li key={point} className="flex items-center gap-3">
                <Check className="size-5 shrink-0 text-primary" />
                {point}
              </li>
            ))}
          </ul>
          <Button asChild size="lg" className="mt-auto w-fit">
            <a href={APP_URLS.findRide}>
              Find a ride
              <ArrowRight data-icon="inline-end" />
            </a>
          </Button>
        </div>
        <div className="flex flex-col gap-8 rounded-3xl bg-primary p-8 text-primary-foreground sm:p-10">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-primary-foreground/15">
            <Car className="size-6" />
          </span>
          <div className="flex flex-col gap-3">
            <h3 className="text-3xl font-bold tracking-tight">Driving anyway?</h3>
            <p className="text-lg opacity-85">Fill your empty seats and share the cost.</p>
          </div>
          <ul className="flex flex-col gap-3">
            {DRIVER_POINTS.map((point) => (
              <li key={point} className="flex items-center gap-3">
                <Check className="size-5 shrink-0" />
                {point}
              </li>
            ))}
          </ul>
          <div className="mt-auto flex flex-wrap gap-3">
            <Button asChild size="lg" variant="secondary">
              <a href={APP_URLS.offerRide}>
                Offer a ride
                <ArrowRight data-icon="inline-end" />
              </a>
            </Button>
            <Button
              asChild
              size="lg"
              variant="ghost"
              className="hover:bg-primary-foreground/10 hover:text-primary-foreground"
            >
              <Link href={ROUTES.drivers}>Learn more</Link>
            </Button>
          </div>
        </div>
      </Reveal>
    </section>
  )
}
