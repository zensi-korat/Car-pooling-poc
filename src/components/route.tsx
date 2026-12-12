import { ArrowRight, Route, Users, Waypoints } from 'lucide-react'
import type { ReactNode } from 'react'

type RouteLineProps = Readonly<{ from: string; to: string; via?: string[]; fromNote?: ReactNode; toNote?: ReactNode }>

// Two dots joined by a line: hollow = start, filled = destination. Stopovers go on one "via" line under it,
// so a ride with stops takes the same space as one without.
export function RouteLine({ from, to, via = [], fromNote, toNote }: RouteLineProps) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex min-w-0 gap-3">
        <div className="flex flex-col items-center py-1.5">
          <span className="size-2.5 rounded-full border-2 border-primary" />
          <span className="my-1 w-px flex-1 bg-border" />
          <span className="size-2.5 rounded-full bg-primary" />
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex min-w-0 flex-col">
            <span className="text-xs text-muted-foreground">From</span>
            <span className="text-base font-medium break-words">{from}</span>
            {fromNote}
          </div>
          <div className="flex min-w-0 flex-col">
            <span className="text-xs text-muted-foreground">To</span>
            <span className="text-base font-medium break-words">{to}</span>
            {toNote}
          </div>
        </div>
      </div>
      {via.length > 0 && (
        <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Waypoints className="size-3.5 shrink-0" />
          via <span className="font-medium text-foreground">{via.join(' · ')}</span>
        </span>
      )}
    </div>
  )
}

// "Ahmedabad → Mumbai" inside a sentence or a line of text, with an arrow icon sized to the text.
export function FromTo({ from, to }: Readonly<{ from: string; to: string }>) {
  return (
    <>
      {from} <ArrowRight className="inline size-[1em] align-[-0.125em]" />
      <span className="sr-only">to</span> {to}
    </>
  )
}

// Shown when a rider's stretch is only part of the driver's route.
export function PartOfRide({ from, to }: Readonly<{ from: string; to: string }>) {
  return (
    <span className="flex w-fit items-center gap-1.5 rounded-lg bg-secondary px-2.5 py-1 text-sm text-secondary-foreground">
      <Route className="size-3.5 shrink-0" />
      <span>
        Part of the <FromTo from={from} to={to} /> ride
      </span>
    </span>
  )
}

// The stretch of a ride a booking covers, and how many seats. Wraps instead of truncating: it's the only place
// the driver and admin see where a rider gets on and off.
export function BookedStretch({ from, to, seats }: Readonly<{ from: string; to: string; seats: number }>) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-muted px-3 py-2 text-sm">
      <span className="size-2 rounded-full border-2 border-primary" />
      <span className="font-medium">{from}</span>
      <ArrowRight className="size-3.5 text-muted-foreground" />
      <span className="size-2 rounded-full bg-primary" />
      <span className="font-medium">{to}</span>
      <span className="ml-auto flex items-center gap-1 text-muted-foreground tabular-nums">
        <Users className="size-3.5" />
        {seats} {seats === 1 ? 'seat' : 'seats'}
      </span>
    </div>
  )
}
