import { CircleCheck, ShieldCheck } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ENTER } from '@/lib/animation'
import { cn } from '@/lib/utils'

const RIDE_STOPS = [
  { place: 'Ahmedabad', time: '7:30 AM' },
  { place: 'Nadiad', time: '8:15 AM' },
  { place: 'Vadodara', time: '9:00 AM' },
]

// A picture of the product, not a real ride: hidden from screen readers and search engines.
export function HeroRideCard() {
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
