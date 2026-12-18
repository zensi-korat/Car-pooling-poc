import { BellRing, IndianRupee, MapPin, Route } from 'lucide-react'

import { BentoCard } from '@/components/BentoCard'
import { Reveal } from '@/components/motion'
import { SectionHeading } from '@/components/SectionHeading'

import { BookingAlerts } from './BookingAlerts'
import { FuelSplit } from './FuelSplit'
import { RouteStops } from './RouteStops'
import { SeatRow } from './SeatRow'

export function DriverBenefits() {
  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 py-24">
      <SectionHeading eyebrow="Why drive with Pool" title="Same trip, fewer empty seats, lower cost." />
      <Reveal className="grid gap-4 lg:grid-cols-3">
        <BentoCard
          dark
          icon={IndianRupee}
          title="Cover your fuel costs"
          text="Riders pay per seat for their stretch, so a trip you were taking anyway costs you less."
          className="lg:col-span-2"
        >
          <FuelSplit />
        </BentoCard>
        <BentoCard
          icon={Route}
          title="Your route, your price"
          text="You choose the route, the stops, the departure time and the per-seat price, within a fair range for the route."
        >
          <RouteStops />
        </BentoCard>
        <BentoCard
          icon={MapPin}
          title="Riders join along the way"
          text="Riders can get on at any of your stops and off at any later one. More seats filled on the same trip."
        >
          <SeatRow />
        </BentoCard>
        <BentoCard
          icon={BellRing}
          title="Know who’s coming"
          text="See every booking on your ride, and get notified the moment someone books or cancels."
          className="lg:col-span-2"
        >
          <BookingAlerts />
        </BentoCard>
      </Reveal>
    </section>
  )
}
