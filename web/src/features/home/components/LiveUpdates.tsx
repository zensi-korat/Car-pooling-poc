import { BellRing, Car, CircleCheck, type LucideIcon } from 'lucide-react'

type Update = Readonly<{ icon: LucideIcon; title: string; text: string; time: string }>

const UPDATES: Update[] = [
  { icon: CircleCheck, title: 'Seat booked', text: 'Nadiad → Vadodara, tomorrow 8:15 AM', time: 'Now' },
  { icon: BellRing, title: 'Ride leaves in 30 minutes', text: 'Meet Ravi at the Nadiad stop', time: '7:45' },
  { icon: Car, title: 'Driver is at your stop', text: 'White Swift · GJ 01 AB 1234', time: '8:14' },
]

export function LiveUpdates() {
  return (
    <ul aria-hidden className="grid gap-3 sm:grid-cols-3">
      {UPDATES.map(({ icon: Icon, title, text, time }) => (
        <li key={title} className="flex flex-col gap-3 rounded-2xl bg-muted p-4">
          <div className="flex items-center justify-between">
            <span className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Icon className="size-4" />
            </span>
            <span className="text-xs text-muted-foreground">{time}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-sm font-semibold">{title}</span>
            <span className="text-xs text-muted-foreground">{text}</span>
          </div>
        </li>
      ))}
    </ul>
  )
}
