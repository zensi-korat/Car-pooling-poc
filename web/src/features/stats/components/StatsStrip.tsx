import { CountUp, Reveal } from '@/components/motion'

import { getStats } from '../api/statsApi'

export async function StatsStrip() {
  const { riders, drivers, ridesCompleted, kmShared } = await getStats()
  const items = [
    { value: riders, label: 'riders' },
    { value: drivers, label: 'drivers' },
    { value: ridesCompleted, label: 'rides shared' },
    ...(kmShared === undefined ? [] : [{ value: kmShared, label: 'km travelled together' }]),
  ]

  return (
    <section aria-label="Pool in numbers" className="border-b">
      <Reveal className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-y-10 px-4 py-16 lg:grid-cols-4">
        {items.map(({ value, label }) => (
          <div key={label} className="flex flex-col gap-1 border-l-2 border-primary pl-5">
            <CountUp value={value} className="text-4xl font-bold tracking-tighter sm:text-5xl" />
            <span className="text-muted-foreground">{label}</span>
          </div>
        ))}
      </Reveal>
    </section>
  )
}
