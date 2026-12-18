import { Search, Ticket, Users, type LucideIcon } from 'lucide-react'

import { SectionHeading } from '@/components/SectionHeading'
import { StepTimeline } from '@/components/StepTimeline'

type Step = Readonly<{ icon: LucideIcon; title: string; text: string }>

const STEPS: Step[] = [
  {
    icon: Search,
    title: 'Search your route',
    text: 'Tell us where you start and where you are going. We find rides with a stop near you, even when the driver goes further.',
  },
  {
    icon: Ticket,
    title: 'Book your seats',
    text: 'Pick a ride and book up to 8 seats, from any stop to any later stop on the route.',
  },
  {
    icon: Users,
    title: 'Ride together',
    text: 'Meet at the stop, share the trip and split the cost. No detours, no surprises.',
  },
]

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-14">
      <div className="mx-auto grid w-full max-w-6xl gap-16 px-4 py-24 lg:grid-cols-2">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <SectionHeading eyebrow="How it works" title="From search to seat in three steps." />
        </div>
        <StepTimeline steps={STEPS} />
      </div>
    </section>
  )
}
