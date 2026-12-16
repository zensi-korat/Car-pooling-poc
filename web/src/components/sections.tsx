import {
  ArrowRight,
  BellRing,
  Car,
  CircleCheck,
  IndianRupee,
  MapPin,
  Search,
  ShieldCheck,
  Ticket,
  Users,
  type LucideIcon,
} from 'lucide-react'

import { GrowOnScroll, Reveal, ScrollRows } from '@/components/motion'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { APP_URLS } from '@/lib/app-urls'
import { cn } from '@/lib/utils'

type Item = Readonly<{ icon: LucideIcon; title: string; text: string }>

const HEADLINE = [
  { words: ['Share', 'the', 'ride.'], accent: false },
  { words: ['Split', 'the', 'cost.'], accent: true },
]

// Plain CSS animation: it plays as soon as the HTML arrives, before any JavaScript.
const ENTER =
  'motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-8 motion-safe:duration-700 motion-safe:fill-mode-both'
// Headline words rise from behind their own overflow-hidden frame (a mask), no fade.
const WORD_ENTER =
  'motion-safe:animate-in motion-safe:slide-in-from-bottom-[110%] motion-safe:duration-900 motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:fill-mode-both'
// One per headline word. Tailwind only sees class names written out in full.
const WORD_DELAYS = ['delay-100', 'delay-180', 'delay-260', 'delay-340', 'delay-420', 'delay-500']

const ROUTE_ROWS: [string, string][][] = [
  [
    ['Ahmedabad', 'Vadodara'],
    ['Mumbai', 'Pune'],
    ['Delhi', 'Jaipur'],
    ['Bengaluru', 'Mysuru'],
  ],
  [
    ['Surat', 'Mumbai'],
    ['Chennai', 'Puducherry'],
    ['Hyderabad', 'Vijayawada'],
    ['Kochi', 'Munnar'],
  ],
]

const STEPS: Item[] = [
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

const FEATURES: Item[] = [
  {
    icon: IndianRupee,
    title: 'Pay for your stretch',
    text: 'Get on and off at any stop. You only pay for the part of the route you travel.',
  },
  {
    icon: ShieldCheck,
    title: 'Verified people and cars',
    text: 'Every phone number is verified by SMS, and our team checks each vehicle’s RC and licence before it can carry riders.',
  },
  {
    icon: MapPin,
    title: 'Stops along the way',
    text: 'Drivers add stops on their route, so you can be picked up close to home instead of at the start.',
  },
  {
    icon: BellRing,
    title: 'Live updates',
    text: 'Get notified the moment a ride is booked, changed or cancelled.',
  },
]

function SectionHeading({ eyebrow, title }: Readonly<{ eyebrow: string; title: string }>) {
  return (
    <Reveal className="flex max-w-3xl flex-col gap-3">
      <p className="text-sm font-semibold tracking-widest text-primary uppercase">{eyebrow}</p>
      <h2 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl">{title}</h2>
    </Reveal>
  )
}

const RIDE_STOPS = [
  { place: 'Ahmedabad', time: '7:30 AM' },
  { place: 'Nadiad', time: '8:15 AM' },
  { place: 'Vadodara', time: '9:00 AM' },
]

// A picture of the product, not a real ride: hidden from screen readers and search engines.
function HeroRideCard() {
  return (
    <div
      aria-hidden
      className={cn('relative w-full max-w-sm justify-self-center lg:justify-self-end', ENTER, 'delay-700')}
    >
      <Card className="shadow-2xl motion-safe:rotate-2">
        <CardHeader className="flex items-center justify-between gap-4">
          <CardTitle>Tomorrow</CardTitle>
          <Badge variant="secondary">2 seats left</Badge>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <ol className="flex flex-col gap-4 border-l-2 border-dashed border-primary/40 pl-5">
            {RIDE_STOPS.map(({ place, time }) => (
              <li key={place} className="relative flex justify-between gap-4">
                <span className="absolute top-1.5 -left-[1.6rem] size-3 rounded-full border-2 border-primary bg-card" />
                <span className="font-medium">{place}</span>
                <span className="text-muted-foreground">{time}</span>
              </li>
            ))}
          </ol>
          <div className="flex items-center justify-between gap-4 border-t pt-4">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
                R
              </span>
              <div className="flex flex-col">
                <span className="font-medium">Ravi</span>
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <ShieldCheck className="size-3.5 text-primary" />
                  Verified driver
                </span>
              </div>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-2xl font-bold">₹300</span>
              <span className="text-xs text-muted-foreground">per seat</span>
            </div>
          </div>
        </CardContent>
      </Card>
      <div
        className={cn(
          'absolute -bottom-6 -left-4 flex items-center gap-2 rounded-xl bg-card px-4 py-3 text-sm font-medium text-card-foreground shadow-xl',
          'motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-90 motion-safe:fill-mode-both motion-safe:delay-1200 motion-safe:duration-500',
        )}
      >
        <CircleCheck className="size-5 text-primary" />
        Seat booked
      </div>
    </div>
  )
}

export function Hero() {
  return (
    <section className="relative isolate -mt-14 overflow-hidden bg-foreground text-background">
      <div aria-hidden className="absolute -top-40 -right-32 -z-10 size-[36rem] rounded-full bg-primary/40 blur-3xl" />
      <div
        aria-hidden
        className="absolute -bottom-56 -left-40 -z-10 size-[30rem] rounded-full bg-primary/20 blur-3xl"
      />
      <div className="mx-auto grid min-h-svh w-full max-w-6xl items-center gap-16 px-4 pt-32 pb-24 lg:grid-cols-[1.2fr_1fr]">
        <div className="flex flex-col gap-8">
          <p className={cn('flex items-center gap-2 text-sm font-medium text-background/70', ENTER)}>
            <span className="size-2 rounded-full bg-primary" />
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
          <div className={cn('flex flex-col gap-3 sm:flex-row', ENTER, 'delay-700')}>
            <Button asChild size="lg">
              <a href={APP_URLS.findRide}>
                <Search data-icon="inline-start" />
                Find a ride
              </a>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <a href={APP_URLS.offerRide}>
                <Car data-icon="inline-start" />
                Offer a ride
              </a>
            </Button>
          </div>
        </div>
        <HeroRideCard />
      </div>
    </section>
  )
}

export function RouteRibbon() {
  return (
    <section aria-label="Popular routes" className="overflow-hidden border-b py-8">
      <ScrollRows className="flex flex-col gap-3">
        {ROUTE_ROWS.map((row, rowIndex) => (
          <div key={rowIndex} className="flex w-max gap-3">
            {[...row, ...row, ...row].map(([from, to], index) => (
              <span
                key={`${from}-${index}`}
                className={cn(
                  'flex items-center gap-2 rounded-full border px-4 py-2 text-lg font-semibold whitespace-nowrap sm:text-2xl',
                  rowIndex % 2 && 'border-transparent bg-secondary text-secondary-foreground',
                )}
              >
                {from}
                <ArrowRight className="size-4 text-primary sm:size-5" />
                {to}
              </span>
            ))}
          </div>
        ))}
      </ScrollRows>
    </section>
  )
}

export function HowItWorks() {
  return (
    <section id="how-it-works" className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 py-24">
      <SectionHeading eyebrow="How it works" title="From search to seat in three steps." />
      <Reveal className="grid gap-12 sm:grid-cols-3">
        {STEPS.map(({ icon: Icon, title, text }, index) => (
          <div key={title} className="flex flex-col gap-4 border-t-2 border-foreground pt-6">
            <span className="text-6xl font-bold tracking-tighter text-primary">0{index + 1}</span>
            <h3 className="flex items-center gap-2 text-xl font-semibold">
              <Icon className="size-5 text-primary" />
              {title}
            </h3>
            <p className="text-muted-foreground">{text}</p>
          </div>
        ))}
      </Reveal>
    </section>
  )
}

export function Features() {
  return (
    <section className="bg-muted">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 py-24">
        <SectionHeading eyebrow="Why Pool" title="Built for people who share the road every day." />
        <Reveal className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <Card key={title} className="transition-transform duration-300 hover:-translate-y-1 hover:shadow-lg">
              <CardHeader className="gap-4">
                <span className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="size-6" />
                </span>
                <CardTitle className="text-lg">{title}</CardTitle>
                <CardDescription className="text-base">{text}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </Reveal>
      </div>
    </section>
  )
}

export function CallToAction() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-24">
      <GrowOnScroll className="flex flex-col items-center gap-6 rounded-3xl bg-primary px-6 py-20 text-center text-primary-foreground">
        <h2 className="text-4xl font-bold tracking-tight text-balance sm:text-6xl">Going somewhere soon?</h2>
        <p className="max-w-md text-lg opacity-90">
          Create a free account and find your first ride, or fill your empty seats.
        </p>
        <Button asChild size="lg" variant="secondary">
          <a href={APP_URLS.signup}>
            Create a free account
            <ArrowRight data-icon="inline-end" />
          </a>
        </Button>
      </GrowOnScroll>
    </section>
  )
}
