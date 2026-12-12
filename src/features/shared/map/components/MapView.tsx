import { useEffect, type ReactNode } from 'react'
import { CircleMarker, MapContainer, Polyline, TileLayer, Tooltip, useMap } from 'react-leaflet'
import { env } from '@/config/env'
import { cn } from '@/lib/utils'
import { selectResolvedTheme, useThemeStore } from '@/stores/themeStore'
import type { LatLng } from '../map'

const INDIA_CENTER: LatLng = [22.5, 78.9]
const TILE_URLS: Record<'light' | 'dark', string> = {
  light: `https://{s}-tiles.locationiq.com/v3/streets/r/{z}/{x}/{y}.png?key=${env.locationIqKey}`,
  dark: `https://{s}-tiles.locationiq.com/v3/dark/r/{z}/{x}/{y}.png?key=${env.locationIqKey}`,
}
const ATTRIBUTION =
  '&copy; <a href="https://locationiq.com">LocationIQ</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
const ROAD_STYLE = { className: 'stroke-primary', weight: 4 }
const STRAIGHT_STYLE = { className: 'stroke-primary', weight: 3, dashArray: '6 8' }
const DOT_STYLES = {
  start: { radius: 7, className: 'fill-background stroke-primary', fillOpacity: 1, weight: 3 },
  stop: { radius: 5, className: 'fill-background stroke-primary', fillOpacity: 1, weight: 2 },
  end: { radius: 7, className: 'fill-primary stroke-background', fillOpacity: 1, weight: 2 },
}

type MapViewProps = Readonly<{ className?: string; children: ReactNode }>

// The map box with LocationIQ pictures in the app's theme. Give it a height through `className`.
export function MapView({ className, children }: MapViewProps) {
  const theme = useThemeStore(selectResolvedTheme)

  return (
    // `isolate` keeps Leaflet's high z-indexes inside the map, so it can't cover dropdowns and dialogs.
    <MapContainer center={INDIA_CENTER} zoom={5} className={cn('isolate rounded-xl border', className)}>
      <TileLayer url={TILE_URLS[theme]} attribution={ATTRIBUTION} />
      {children}
    </MapContainer>
  )
}

// MapContainer reads `center` only once, so later moves go through Leaflet's own map object.
// Keep `points` the same array until they really change (useMemo): a new array moves the map again.
export function FitBounds({ points }: Readonly<{ points: LatLng[] }>) {
  const map = useMap()

  useEffect(() => {
    if (points.length > 0) map.fitBounds(points, { padding: [48, 48], maxZoom: 14 })
  }, [map, points])

  return null
}

type RoutePathProps = Readonly<{ points: LatLng[]; road: LatLng[] | undefined; endLabel: string }>

// The road once LocationIQ answers; dashed straight lines between the points until then (or if it fails).
export function RoutePath({ points, road, endLabel }: RoutePathProps) {
  return (
    <>
      {/* New key = a fresh line: Leaflet's setStyle merges styles, so the old dashes would stay on the road. */}
      <Polyline
        key={road ? 'road' : 'straight'}
        positions={road ?? points}
        pathOptions={road ? ROAD_STYLE : STRAIGHT_STYLE}
      />
      <PlaceDot position={points[points.length - 1]} label={endLabel} />
    </>
  )
}

type PlaceDotProps = Readonly<{ position: LatLng; label: string; kind?: keyof typeof DOT_STYLES }>

export function PlaceDot({ position, label, kind = 'end' }: PlaceDotProps) {
  const { radius, ...style } = DOT_STYLES[kind]
  return (
    <CircleMarker center={position} radius={radius} pathOptions={style}>
      <Tooltip permanent direction="top" offset={[0, -8]}>
        {label}
      </Tooltip>
    </CircleMarker>
  )
}
