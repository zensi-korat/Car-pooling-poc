const STOPS = ['Ahmedabad', 'Anand', 'Vadodara']

export function RouteStops() {
  return (
    <div aria-hidden className="flex flex-col gap-6">
      <div className="relative flex justify-between">
        <span className="absolute inset-x-2 top-2 border-t-2 border-dashed border-primary/40" />
        {STOPS.map((stop) => (
          <span key={stop} className="relative flex flex-col items-center gap-2 first:items-start last:items-end">
            <span className="size-4 rounded-full border-[3px] border-primary bg-card" />
            <span className="text-sm font-medium">{stop}</span>
          </span>
        ))}
      </div>
      <div className="flex items-center justify-between rounded-xl bg-muted px-4 py-3 text-sm">
        <span className="text-muted-foreground">Price per seat</span>
        <span className="font-semibold">₹250</span>
      </div>
    </div>
  )
}
