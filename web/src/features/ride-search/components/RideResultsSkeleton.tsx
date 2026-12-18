import { Skeleton } from '@/components/ui/skeleton'

// Same size as the search form and the first rides, shown while RideResults streams in.
export function RideResultsSkeleton() {
  return (
    <div className="relative mx-auto -mt-12 flex w-full max-w-6xl flex-col gap-16 px-4 pb-24">
      <Skeleton className="h-36 rounded-2xl bg-card shadow-2xl sm:h-20" />
      <div className="flex flex-col gap-3">
        <Skeleton className="h-9 w-72" />
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className="h-24 rounded-2xl" />
        ))}
      </div>
    </div>
  )
}
