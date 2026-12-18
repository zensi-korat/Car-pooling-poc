import { Skeleton } from '@/components/ui/skeleton'

// Shown for a moment while PopularRouteDetails streams in after a client-side navigation. Same size as the hero
// and the rides list, so nothing jumps when the real content arrives.
export function PopularRouteSkeleton() {
  return (
    <>
      <section className="-mt-14 bg-foreground">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pt-40 pb-24">
          <Skeleton className="h-7 w-36 rounded-full bg-background/10" />
          <Skeleton className="h-14 w-full max-w-2xl bg-background/10 sm:h-18" />
          <Skeleton className="h-6 w-full max-w-md bg-background/10" />
          <Skeleton className="h-10 w-72 rounded-full bg-background/10" />
        </div>
      </section>
      <div className="mx-auto grid w-full max-w-6xl gap-12 px-4 py-24 lg:grid-cols-[1fr_1.6fr]">
        <Skeleton className="h-32" />
        <div className="flex flex-col gap-3">
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="h-24 rounded-2xl" />
          ))}
        </div>
      </div>
    </>
  )
}
