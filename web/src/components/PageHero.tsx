import type { ReactNode } from 'react'

import { DotGrid } from '@/components/DotGrid'
import { ENTER } from '@/lib/animation'
import { cn } from '@/lib/utils'

type PageHeroProps = Readonly<{ eyebrow: string; title: string; text: string; children?: ReactNode }>

// The dark opening of every inner page. Like the home Hero, it slides under the see-through header.
export function PageHero({ eyebrow, title, text, children }: PageHeroProps) {
  return (
    <section className="relative isolate -mt-14 overflow-hidden bg-foreground text-background">
      <DotGrid />
      <div aria-hidden className="absolute -top-40 -right-32 -z-10 size-[30rem] rounded-full bg-primary/40 blur-3xl" />
      <div
        aria-hidden
        className="absolute -bottom-48 left-1/4 -z-10 size-[24rem] rounded-full bg-primary/15 blur-3xl"
      />
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pt-40 pb-24">
        <p
          className={cn(
            'flex w-fit items-center gap-2 rounded-full border border-background/15 bg-background/5 px-3 py-1 text-sm font-medium text-background/80',
            ENTER,
          )}
        >
          <span className="size-1.5 rounded-full bg-primary" />
          {eyebrow}
        </p>
        <h1
          className={cn('max-w-3xl text-5xl font-bold tracking-tighter text-balance sm:text-7xl', ENTER, 'delay-100')}
        >
          {title}
        </h1>
        <p className={cn('max-w-xl text-lg text-background/70 sm:text-xl', ENTER, 'delay-200')}>{text}</p>
        {children && <div className={cn('flex flex-wrap gap-3', ENTER, 'delay-300')}>{children}</div>}
      </div>
    </section>
  )
}
