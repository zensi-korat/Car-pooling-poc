import type { LucideIcon } from 'lucide-react'

import { StepProgress } from '@/components/motion'

type Step = Readonly<{ icon: LucideIcon; title: string; text: string }>

// A vertical list of steps; the line between them fills as you scroll (StepProgress).
export function StepTimeline({ steps }: Readonly<{ steps: Step[] }>) {
  return (
    <StepProgress>
      <ol className="flex flex-col">
        {steps.map(({ icon: Icon, title, text }, index) => (
          <li key={title} data-step className="group relative flex gap-6 pb-16 last:pb-0">
            <span className="absolute top-14 bottom-2 left-7 w-0.5 -translate-x-1/2 bg-border group-last:hidden">
              <span data-step-line className="block size-full origin-top bg-primary" />
            </span>
            <span
              data-step-dot
              className="relative flex size-14 shrink-0 items-center justify-center rounded-full border-2 border-primary bg-card text-primary transition-colors duration-500 data-active:bg-primary data-active:text-primary-foreground"
            >
              <Icon className="size-6" />
            </span>
            <div className="flex flex-col gap-2 pt-1">
              <span className="text-sm font-semibold tracking-widest text-primary uppercase">Step 0{index + 1}</span>
              <h3 className="text-2xl font-semibold">{title}</h3>
              <p className="text-lg text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </StepProgress>
  )
}
