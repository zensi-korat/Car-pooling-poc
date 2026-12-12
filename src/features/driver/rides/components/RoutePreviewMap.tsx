import { MapPinned } from 'lucide-react'
import { useMemo } from 'react'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { FitBounds, MapView, PlaceDot, RoutePath } from '@/features/shared/map/components/MapView'
import { kmBetween, type LatLng } from '@/features/shared/map/map'
import type { Place, RoadRoute } from '@/features/shared/places/api/placesSchema'
import { formatKm } from '@/lib/format'

type RoutePreviewMapProps = Readonly<{
  origin: Place | null
  stops: Place[] // the stopovers picked so far
  destination: Place | null
  route: LatLng[] | undefined // every place in driving order, once both ends are chosen
  road: RoadRoute | undefined
}>

export function RoutePreviewMap({ origin, stops, destination, route, road }: RoutePreviewMapProps) {
  // Both places: fit the route. One place: zoom to it.
  const points = useMemo((): LatLng[] => {
    if (route) return road?.line ?? route
    const place = origin ?? destination
    return place ? [[place.lat, place.lng]] : []
  }, [route, road, origin, destination])

  if (!origin && !destination) {
    return (
      <Empty className="min-h-80 rounded-xl border border-dashed bg-card">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <MapPinned />
          </EmptyMedia>
          <EmptyTitle>See your route here</EmptyTitle>
          <EmptyDescription>Choose where the ride starts and ends to check the route on the map.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <MapView className="min-h-80">
      {origin && <PlaceDot position={[origin.lat, origin.lng]} label={origin.label} kind="start" />}
      {stops.map((stop, index) => (
        <PlaceDot
          key={index}
          position={[stop.lat, stop.lng]}
          label={withKm(stop.label, road && kmBetween(road.legsKm, 0, index + 1))}
          kind="stop"
        />
      ))}
      {destination &&
        (route ? (
          <RoutePath points={route} road={road?.line} endLabel={withKm(destination.label, road?.km)} />
        ) : (
          <PlaceDot position={[destination.lat, destination.lng]} label={destination.label} />
        ))}
      <FitBounds points={points} />
    </MapView>
  )
}

// "Surat · 264 km": how far each stop is from the start, by road.
function withKm(label: string, km: number | undefined): string {
  return km === undefined ? label : `${label} · ${formatKm(km)}`
}
