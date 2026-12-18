import { Armchair } from 'lucide-react'

import { cn } from '@/lib/utils'

const SEATS = [true, true, true, false]

export function SeatRow() {
  return (
    <div aria-hidden className="flex flex-col gap-4">
      <div className="flex gap-3">
        {SEATS.map((taken, index) => (
          <span
            key={index}
            className={cn(
              'flex size-14 items-center justify-center rounded-2xl',
              taken ? 'bg-primary text-primary-foreground' : 'border-2 border-dashed border-primary/40 text-primary/60',
            )}
          >
            <Armchair className="size-6" />
          </span>
        ))}
      </div>
      <span className="text-sm text-muted-foreground">3 of 4 seats filled</span>
    </div>
  )
}
