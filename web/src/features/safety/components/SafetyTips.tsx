import { Car, Check, UserRound } from 'lucide-react'

import { Reveal } from '@/components/motion'
import { SectionHeading } from '@/components/SectionHeading'

const RIDER_TIPS = [
  'Check that the car’s make, colour and plate match the ride before you get in.',
  'Share your trip details with a friend or family member.',
  'Wait at the agreed stop, in a public and well-lit place.',
  'Trust your instinct: if something feels wrong, don’t get in.',
]

const DRIVER_TIPS = [
  'Keep your vehicle details up to date so riders recognise your car.',
  'Stick to the route and stops you posted.',
  'Keep your phone charged so riders can reach you on the day.',
  'Drive the way you’d want to be driven: rested, sober and within limits.',
]

export function SafetyTips() {
  return (
    <section className="bg-muted">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 py-24">
        <SectionHeading eyebrow="On the day" title="A few habits that keep every trip easy." />
        <Reveal className="grid gap-4 md:grid-cols-2">
          {[
            { icon: UserRound, title: 'For riders', tips: RIDER_TIPS },
            { icon: Car, title: 'For drivers', tips: DRIVER_TIPS },
          ].map(({ icon: Icon, title, tips }) => (
            <div key={title} className="flex flex-col gap-6 rounded-3xl bg-card p-8 ring-1 ring-foreground/10 sm:p-10">
              <h3 className="flex items-center gap-3 text-2xl font-semibold">
                <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="size-5" />
                </span>
                {title}
              </h3>
              <ul className="flex flex-col gap-4">
                {tips.map((tip) => (
                  <li key={tip} className="flex gap-3">
                    <Check className="mt-0.5 size-5 shrink-0 text-primary" />
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  )
}
