import { CalendarPlus, Car, ShieldCheck, UserPlus, type LucideIcon } from 'lucide-react'

import { SectionHeading } from '@/components/SectionHeading'
import { StepTimeline } from '@/components/StepTimeline'

type Step = Readonly<{ icon: LucideIcon; title: string; text: string }>

const STEPS: Step[] = [
  {
    icon: UserPlus,
    title: 'Sign up and verify',
    text: 'Create a free account and confirm your phone number with the code we send by SMS.',
  },
  {
    icon: Car,
    title: 'Add your vehicle',
    text: 'Enter its make, model, colour and plate, then upload its RC and your driving licence.',
  },
  {
    icon: ShieldCheck,
    title: 'Get approved',
    text: 'Our team reviews your documents. You get an email when the vehicle is approved, or a note on what to fix.',
  },
  {
    icon: CalendarPlus,
    title: 'Post your first ride',
    text: 'Pick the route and stops, the departure time and the price per seat. Riders can book straight away.',
  },
]

export function DriverSteps() {
  return (
    <section className="bg-muted">
      <div className="mx-auto grid w-full max-w-6xl gap-16 px-4 py-24 lg:grid-cols-2">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <SectionHeading eyebrow="How to start" title="From sign-up to your first ride in four steps." />
        </div>
        <StepTimeline steps={STEPS} />
      </div>
    </section>
  )
}
