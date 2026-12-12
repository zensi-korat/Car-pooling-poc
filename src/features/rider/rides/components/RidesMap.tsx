import { divIcon } from 'leaflet'
import { useMemo } from 'react'
import { Marker } from 'react-leaflet'
import MarkerClusterGroup from 'react-leaflet-cluster'
import { FitBounds, MapView, PlaceDot, RoutePath } from '@/features/shared/map/components/MapView'
import type { LatLng } from '@/features/shared/map/map'
import { useRoadRoute } from '@/features/shared/places/hooks/useRoadRoute'
import { formatFare } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { SearchRide } from '../api/ridesSchema'
import { routePoints } from '../rides'

const BUBBLE_CLASSES =
  'absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border px-2.5 py-1 font-sans text-sm font-semibold tabular-nums shadow-md'

// A 0×0 icon sitting exactly on the point; the bubble inside is centred on it.
// `html` is raw HTML: only put our own formatted values in it, never text people typed.
function bubbleIcon(text: string, isSelected = false) {
  const colours = isSelected ? 'border-primary bg-primary text-primary-foreground' : 'bg-background text-foreground'
  return divIcon({
    className: '',
    iconSize: [0, 0],
    html: `<span class="${cn(BUBBLE_CLASSES, colours)}">${text}</span>`,
  })
}

// The bubble that stands in for nearby rides when the map is zoomed out.
function clusterIcon(cluster: Readonly<{ getChildCount: () => number }>) {
  return bubbleIcon(`${cluster.getChildCount()} rides`)
}

type RidesMapProps = Readonly<{
  rides: SearchRide[]
  selectedRide: SearchRide | undefined
  onSelect: (id: string) => void
}>

export function RidesMap({ rides, selectedRide, onSelect }: RidesMapProps) {
  const route = useMemo(() => selectedRide && routePoints(selectedRide), [selectedRide])
  const roadRoute = useRoadRoute(route)

  // A picked ride: fit its route. Otherwise: fit every ride's pickup stop.
  const points = useMemo(
    (): LatLng[] =>
      route ? (roadRoute.data?.line ?? route) : rides.map((ride) => [ride.fromStop.lat, ride.fromStop.lng]),
    [rides, route, roadRoute.data],
  )
  // Every stop but the last (RoutePath marks it) and the pickup (the price bubble marks it).
  const stopDots = (selectedRide?.stops ?? []).slice(0, -1).filter((stop) => stop.id !== selectedRide?.fromStop.id)

  return (
    <MapView className="h-96 lg:sticky lg:top-6 lg:h-[calc(100svh-3rem)]">
      <MarkerClusterGroup iconCreateFunction={clusterIcon} showCoverageOnHover={false}>
        {rides
          .filter((ride) => ride.id !== selectedRide?.id)
          .map((ride) => (
            <RideMarker key={ride.id} ride={ride} isSelected={false} onSelect={onSelect} />
          ))}
      </MarkerClusterGroup>

      {/* Outside the cluster group, so the selected ride never hides inside a "3 rides" bubble. */}
      {selectedRide && route && (
        <>
          <RideMarker ride={selectedRide} isSelected onSelect={onSelect} />
          <RoutePath points={route} road={roadRoute.data?.line} endLabel={selectedRide.destLabel} />
          {stopDots.map((stop) => (
            <PlaceDot
              key={stop.id}
              position={[stop.lat, stop.lng]}
              label={stop.label}
              kind={stop.position === 0 ? 'start' : 'stop'}
            />
          ))}
        </>
      )}

      <FitBounds points={points} />
    </MapView>
  )
}

type RideMarkerProps = Readonly<{ ride: SearchRide; isSelected: boolean; onSelect: (id: string) => void }>

// Sits on the rider's pickup stop and shows the per-seat price of their stretch.
function RideMarker({ ride, isSelected, onSelect }: RideMarkerProps) {
  return (
    <Marker
      position={[ride.fromStop.lat, ride.fromStop.lng]}
      icon={bubbleIcon(formatFare(ride.unitPrice), isSelected)}
      zIndexOffset={isSelected ? 1000 : 0}
      title={`${ride.fromStop.label} → ${ride.toStop.label}`}
      eventHandlers={{ click: () => onSelect(ride.id) }}
    />
  )
}
