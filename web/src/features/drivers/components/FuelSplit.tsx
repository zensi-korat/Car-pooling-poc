import { CountUp } from '@/components/motion'
import { cn } from '@/lib/utils'

const SHARES = ['You', 'Rider 1', 'Rider 2', 'Rider 3']

// Example numbers: a ₹1,200 trip split between four seats.
export function FuelSplit() {
  return (
    <div aria-hidden className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <span className="text-sm font-semibold tracking-widest text-background/60 uppercase">Back in your pocket</span>
        <span className="text-6xl font-bold tracking-tighter sm:text-7xl">
          ₹<CountUp value={900} />
        </span>
        <span className="text-background/60">on a ₹1,200 trip with three riders</span>
      </div>
      <div className="flex h-14 gap-1 overflow-hidden rounded-2xl">
        {SHARES.map((share, index) => (
          <div
            key={share}
            className={cn(
              'flex flex-1 flex-col items-center justify-center text-xs',
              index === 0 ? 'bg-background/15' : 'bg-primary text-primary-foreground',
            )}
          >
            <span className="font-semibold">₹300</span>
            <span className="opacity-80">{share}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
