import { CountUp } from '@/components/motion'
import { cn } from '@/lib/utils'

const STOPS = [
  { place: 'Ahmedabad', mine: false },
  { place: 'Anand', mine: false },
  { place: 'Nadiad', mine: true },
  { place: 'Vadodara', mine: true },
]

// Example numbers: a ₹300 full-route seat, and a rider who only travels the last stretch.
export function StretchPrice() {
  return (
    <div aria-hidden className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
        <div className="flex flex-col gap-1">
          <span className="text-sm font-semibold tracking-widest text-background/60 uppercase">Your seat</span>
          <span className="text-6xl font-bold tracking-tighter sm:text-7xl">
            ₹<CountUp value={120} />
          </span>
        </div>
        <span className="pb-3 text-background/60">
          instead of <span className="line-through">₹300</span> for the full route
        </span>
      </div>
      <div className="relative flex justify-between">
        <span className="absolute inset-x-2 top-2 h-1 rounded-full bg-background/15" />
        <span className="absolute top-2 right-2 left-[66%] h-1 rounded-full bg-primary" />
        {STOPS.map(({ place, mine }) => (
          <span key={place} className="relative flex flex-col items-center gap-2 first:items-start last:items-end">
            <span
              className={cn(
                'size-5 rounded-full border-4',
                mine ? 'border-primary bg-foreground' : 'border-background/30 bg-foreground',
              )}
            />
            <span className={cn('text-xs sm:text-sm', mine ? 'font-semibold' : 'text-background/60')}>{place}</span>
          </span>
        ))}
      </div>
    </div>
  )
}
