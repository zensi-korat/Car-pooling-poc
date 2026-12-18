import { House, MapPin } from 'lucide-react'

export function NearbyStop() {
  return (
    <div
      aria-hidden
      className="relative flex h-36 items-center justify-between overflow-hidden rounded-2xl bg-muted bg-[radial-gradient(var(--color-border)_1px,transparent_1px)] bg-size-[16px_16px] px-8"
    >
      <span className="absolute inset-x-12 top-1/2 border-t-2 border-dashed border-primary/40" />
      <span className="relative flex size-10 items-center justify-center rounded-full bg-card shadow-md">
        <House className="size-5 text-muted-foreground" />
      </span>
      <span className="relative rounded-full bg-card px-3 py-1 text-xs font-semibold shadow-md">600 m</span>
      <span className="relative flex size-10 items-center justify-center">
        <span className="absolute inset-0 rounded-full bg-primary/40 motion-safe:animate-ping" />
        <span className="relative flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md">
          <MapPin className="size-5" />
        </span>
      </span>
    </div>
  )
}
