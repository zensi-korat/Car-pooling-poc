import { BellRing, IndianRupee, MapPin, ShieldCheck } from 'lucide-react'

import { BentoCard } from '@/components/BentoCard'
import { Reveal } from '@/components/motion'
import { SectionHeading } from '@/components/SectionHeading'

import { LiveUpdates } from './LiveUpdates'
import { NearbyStop } from './NearbyStop'
import { StretchPrice } from './StretchPrice'
import { VerifiedChecks } from './VerifiedChecks'

export function WhyPool() {
  return (
    <section className="bg-muted">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 py-24">
        <SectionHeading eyebrow="Why Pool" title="Built for people who share the road every day." />
        <Reveal className="grid gap-4 lg:grid-cols-3">
          <BentoCard
            dark
            icon={IndianRupee}
            title="Pay for your stretch"
            text="Get on and off at any stop. You only pay for the part of the route you travel."
            className="lg:col-span-2"
          >
            <StretchPrice />
          </BentoCard>
          <BentoCard
            icon={ShieldCheck}
            title="Verified people and cars"
            text="Every phone number is verified by SMS, and our team checks each vehicle’s RC and licence."
          >
            <VerifiedChecks />
          </BentoCard>
          <BentoCard
            icon={MapPin}
            title="Stops along the way"
            text="Drivers add stops on their route, so you can be picked up close to home."
          >
            <NearbyStop />
          </BentoCard>
          <BentoCard
            icon={BellRing}
            title="Live updates"
            text="Get notified the moment a ride is booked, changed or cancelled."
            className="lg:col-span-2"
          >
            <LiveUpdates />
          </BentoCard>
        </Reveal>
      </div>
    </section>
  )
}
