import { BellRing } from 'lucide-react'

import { cn } from '@/lib/utils'

const ALERTS = [
  { name: 'Priya', text: 'booked 1 seat · Nadiad → Vadodara', time: 'Just now' },
  { name: 'Arjun', text: 'booked 2 seats · Ahmedabad → Vadodara', time: '5 min ago' },
]

export function BookingAlerts() {
  return (
    <ul aria-hidden className="flex flex-col gap-3">
      {ALERTS.map(({ name, text, time }, index) => (
        <li
          key={name}
          className={cn(
            'flex items-center gap-3 rounded-2xl p-4',
            index === 0 ? 'bg-card shadow-lg ring-1 ring-foreground/10' : 'mx-4 bg-muted opacity-70',
          )}
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
            {name[0]}
          </span>
          <span className="min-w-0 flex-1 truncate text-sm">
            <span className="font-semibold">{name}</span> {text}
          </span>
          <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
            {index === 0 && <BellRing className="size-3.5 text-primary" />}
            {time}
          </span>
        </li>
      ))}
    </ul>
  )
}
