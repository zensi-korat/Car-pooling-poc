import { ArrowRight, BadgeCheck, Car, IndianRupee, ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'

import { DotGrid } from '@/components/DotGrid'
import { APP_URLS } from '@/constants/routes'
import { ENTER } from '@/lib/animation'
import { cn } from '@/lib/utils'

import { HeroRideCard } from './HeroRideCard'

const TRUST = [
  { icon: ShieldCheck, label: 'Verified phones' },
  { icon: BadgeCheck, label: 'Checked vehicles' },
  { icon: IndianRupee, label: 'Pay per stretch' },
]

const HEADLINE = [
  { words: ['Share', 'the', 'ride.'], accent: false },
  { words: ['Split', 'the', 'cost.'], accent: true },
]

// Headline words rise from behind their own overflow-hidden frame (a mask), no fade.
const WORD_ENTER =
  'motion-safe:animate-in motion-safe:slide-in-from-bottom-[110%] motion-safe:duration-900 motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:fill-mode-both'
// One per headline word. Tailwind only sees class names written out in full.
const WORD_DELAYS = ['delay-100', 'delay-180', 'delay-260', 'delay-340', 'delay-420', 'delay-500']

// The search form comes in as children: it belongs to the ride-search feature, and app/page.tsx puts them together.
export function Hero({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <section className="relative isolate -mt-14 overflow-hidden bg-foreground text-background">
      <DotGrid />
      <div aria-hidden className="absolute -top-40 -right-32 -z-10 size-[36rem] rounded-full bg-primary/40 blur-3xl" />
      <div
        aria-hidden
        className="absolute -bottom-56 -left-40 -z-10 size-[30rem] rounded-full bg-primary/20 blur-3xl"
      />
      <div className="mx-auto grid min-h-svh w-full max-w-6xl items-center gap-12 px-4 pt-32 pb-20 lg:grid-cols-[1.2fr_1fr]">
        <div className="flex flex-col gap-8">
          <p
            className={cn(
              'flex w-fit items-center gap-2 rounded-full border border-background/15 bg-background/5 px-3 py-1 text-sm font-medium text-background/80',
              ENTER,
            )}
          >
            <span className="size-1.5 rounded-full bg-primary" />
            Car-pooling for daily commutes and city-to-city trips
          </p>
          <h1 className="text-5xl leading-[0.95] font-bold tracking-tighter sm:text-7xl">
            {HEADLINE.map(({ words, accent }, line) => (
              <span key={line} className={cn('block', accent && 'text-primary')}>
                {words.map((word, index) => (
                  <span key={word + index} className="mr-[0.25em] inline-block overflow-hidden pb-[0.1em] align-top">
                    <span className={cn('inline-block', WORD_ENTER, WORD_DELAYS[line * 3 + index])}>{word}</span>
                  </span>
                ))}
              </span>
            ))}
          </h1>
          <p className={cn('max-w-xl text-lg text-background/70 sm:text-xl', ENTER, 'delay-600')}>
            Pool connects drivers with empty seats to people going the same way. Book a seat in a minute, pay only for
            your stretch.
          </p>
          <ul className={cn('flex flex-wrap gap-x-6 gap-y-2 text-sm text-background/70', ENTER, 'delay-650')}>
            {TRUST.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-2">
                <Icon className="size-4 text-primary" />
                {label}
              </li>
            ))}
          </ul>
        </div>
        <div className={cn('flex flex-col gap-4 lg:order-last lg:col-span-2', ENTER, 'delay-700')}>
          {children}
          <a
            href={APP_URLS.offerRide}
            className="group flex w-fit items-center gap-2 text-sm font-medium text-background/70 hover:text-background"
          >
            <Car className="size-4 text-primary" />
            Driving instead? Offer a ride
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </a>
        </div>
        <HeroRideCard />
      </div>
    </section>
  )
}
