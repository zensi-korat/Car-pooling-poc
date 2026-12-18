import { BellRing, FileCheck2, Smartphone, type LucideIcon } from 'lucide-react'

import { Reveal } from '@/components/motion'
import { SectionHeading } from '@/components/SectionHeading'

type Check = Readonly<{ icon: LucideIcon; title: string; text: string }>

const CHECKS: Check[] = [
  {
    icon: Smartphone,
    title: 'Every phone is verified',
    text: 'Riders and drivers confirm their phone number with a code we send by SMS before they can book or drive.',
  },
  {
    icon: FileCheck2,
    title: 'Every car is checked',
    text: 'Drivers upload the vehicle’s RC and their driving licence. Our team reviews them before the car can carry riders.',
  },
  {
    icon: BellRing,
    title: 'Every booking is on record',
    text: 'Drivers see who booked which seat, and everyone is notified the moment a ride is booked, changed or cancelled.',
  },
]

export function SafetyChecks() {
  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 py-24">
      <SectionHeading eyebrow="Before anyone rides" title="Three checks behind every trip." />
      <Reveal className="grid gap-4 md:grid-cols-3">
        {CHECKS.map(({ icon: Icon, title, text }, index) => (
          <div key={title} className="flex flex-col gap-6 rounded-3xl bg-card p-8 ring-1 ring-foreground/10">
            <div className="flex items-center justify-between">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Icon className="size-6" />
              </span>
              <span className="text-5xl font-bold tracking-tighter text-primary/15">0{index + 1}</span>
            </div>
            <div className="flex flex-col gap-2">
              <h3 className="text-xl font-semibold">{title}</h3>
              <p className="text-muted-foreground">{text}</p>
            </div>
          </div>
        ))}
      </Reveal>
    </section>
  )
}
