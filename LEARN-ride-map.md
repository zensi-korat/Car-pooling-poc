# Maps: Find a ride and the route preview (Leaflet + LocationIQ)

**Rider, Find a ride:** after a search, the results are on the left and a map on the right. Every ride is a price
bubble at the place it starts. Nearby rides merge into a "3 rides" bubble. Picking a ride (on its card **or** on
the map) highlights it, draws the road from start to destination, and zooms the map to fit.

**Driver, Post a ride / Edit ride:** next to the form, a map previews the route as soon as From and To are picked
(section 12).

1. [The big picture](#1-the-big-picture)
2. [The new packages](#2-the-new-packages)
3. [The stylesheets: `index.css`](#3-the-stylesheets-indexcss)
4. [The map box and its pictures: `MapContainer` + `TileLayer`](#4-the-map-box-and-its-pictures)
5. [Price bubbles: `divIcon`](#5-price-bubbles-divicon)
6. [Clustering: `MarkerClusterGroup`](#6-clustering-markerclustergroup)
7. [Picking a ride: state in the page](#7-picking-a-ride-state-in-the-page)
8. [Card ↔ map, both ways](#8-card--map-both-ways)
9. [The road route: `placesApi` + `useRoadRoute`](#9-the-road-route)
10. [Moving the map: `FitBounds`, `useMap()` and `useMemo`](#10-moving-the-map-fitbounds-usemap-and-usememo)
11. [The page layout](#11-the-page-layout)
12. [The driver's route preview (and the shared map module)](#12-the-drivers-route-preview)
13. [Problems we hit (and why)](#13-problems-we-hit-and-why)
14. [Words you met in this step](#14-words-you-met-in-this-step)
15. [Try it yourself](#15-try-it-yourself)

---

## 1. The big picture

A web map is **two separate jobs**, done by two separate things:

| Job                                          | Who does it                     | Where it runs       |
| -------------------------------------------- | ------------------------------- | ------------------- |
| "Pune" → `18.52, 73.85` (name → numbers)     | **LocationIQ** (a web service)  | LocationIQ servers  |
| The map pictures (roads, water, city names)  | **LocationIQ** tile server      | LocationIQ servers  |
| The road line between two points             | **LocationIQ** Directions API   | LocationIQ servers  |
| Show the pictures, drag, zoom, draw pins     | **Leaflet** (a library)         | The browser         |

Leaflet can't find places and LocationIQ can't draw a map in the browser. They work as a chain:

```
Driver types "Kalupur" → LocationIQ gives lat/lng → saved on the ride (our backend)
                                                         │
Rider searches → our backend returns rides (with lat/lng)│
                                                         ▼
                         Leaflet draws a bubble at each ride's originLat/originLng
```

Our backend is never called by the map. Every ride already carries `originLat`, `originLng`, `destLat` and
`destLng` (see `src/features/shared/rides/api/rideSchema.ts`), and those numbers are all a map needs.

The files:

```
src/index.css                                         Leaflet's + the cluster's stylesheets
src/constants/queryKeys.ts                            QUERY_KEYS.roadRoute
src/features/shared/places/                           everything that talks to LocationIQ
  api/placesSchema.ts                                 roadRouteSchema, RouteEnds
  api/placesApi.ts                                    getRoadRoute()
  hooks/useRoadRoute.ts                               when to ask for a road line
src/features/shared/map/                              map pieces BOTH roles use
  components/MapView.tsx                              MapView, FitBounds, RoutePath, PlaceDot
  map.ts                                              LatLng type, straightLine()
  __tests__/map.test.ts
src/features/rider/rides/components/
  RidesMap.tsx                                        rider's map (price bubbles, clusters, picked ride)
  SearchResults.tsx                                   "Show on map" button, card scrolls into view
src/pages/rider/RiderSearchPage.tsx                   which ride is picked; list + map side by side
src/features/driver/rides/components/
  RoutePreviewMap.tsx                                 driver's preview (start dot, route, end dot)
  RideForm.tsx                                        form + preview side by side
```

---

## 2. The new packages

| Package                         | What it is                                                                 |
| ------------------------------- | -------------------------------------------------------------------------- |
| `leaflet`                       | The map engine (plain JavaScript, knows nothing about React).              |
| `react-leaflet`                 | React components on top of it: `<MapContainer>`, `<Marker>`, `<Polyline>`… |
| `react-leaflet-cluster`         | `<MarkerClusterGroup>`: merges nearby markers (uses `leaflet.markercluster`). |
| `@types/leaflet` (dev)          | Describes Leaflet to TypeScript, so `map.fitBound(...)` (typo) is an error. |
| `@types/leaflet.markercluster` (dev) | The same for the cluster library (its props use these types).         |

Before installing `react-leaflet-cluster` we checked its **peer dependencies** with `npm view react-leaflet-cluster
peerDependencies`: version 4 wants `react-leaflet ^5` and `react ^19`, which is exactly what we have.

---

## 3. The stylesheets: `index.css`

```css
@import "leaflet/dist/leaflet.css";
@import "react-leaflet-cluster/dist/assets/MarkerCluster.css";
```

- **Leaflet's CSS** places every map picture with `position: absolute`. Without it the pictures pile up down the
  page instead of joining into one map.
- **`MarkerCluster.css`** is only the merge/split animation. We skip `MarkerCluster.Default.css` on purpose: it
  holds the library's green/yellow circles, and we draw our own bubbles.

These are the libraries' own files. The project rule "no CSS files besides `index.css`" is about *our* styles,
which stay Tailwind classes.

---

## 4. The map box and its pictures

Both maps start from the shared `MapView` (`features/shared/map/components/MapView.tsx`):

```tsx
export function MapView({ className, children }: MapViewProps) {
  const theme = useThemeStore(selectResolvedTheme)

  return (
    <MapContainer center={INDIA_CENTER} zoom={5} className={cn('isolate rounded-lg border', className)}>
      <TileLayer url={TILE_URLS[theme]} attribution={ATTRIBUTION} />
      {children}
    </MapContainer>
  )
}
```

Each map passes its own height and puts its own markers inside:
`<MapView className="h-96 lg:sticky lg:top-6 lg:h-[calc(100svh-3rem)]">…</MapView>` (rider) or
`<MapView className="min-h-80">…</MapView>` (driver).

### `MapContainer`: the box

- `center` + `zoom` = where the map starts. **They are read only once**, when the map first appears (see section 10).
- `h-96` / `min-h-80` (from the caller): a Leaflet map **must have a height**. With no height it's 0px tall and invisible.
- `isolate`: Leaflet gives its layers `z-index` values up to 1000. `isolate` starts a new *stacking context*,
  so those numbers only count inside the map and the map can't cover our dropdowns and dialogs.
- `lg:sticky lg:top-6 lg:h-[calc(100svh-3rem)]`: on wide screens, the map is as tall as the screen
  (minus 3rem of padding) and stays put while the ride list scrolls.

### `TileLayer`: the pictures

The map is made of **tiles**: 256×256 pictures that Leaflet downloads and puts together like a puzzle.

```ts
const TILE_URLS: Record<'light' | 'dark', string> = {
  light: `https://{s}-tiles.locationiq.com/v3/streets/r/{z}/{x}/{y}.png?key=${env.locationIqKey}`,
  dark: `https://{s}-tiles.locationiq.com/v3/dark/r/{z}/{x}/{y}.png?key=${env.locationIqKey}`,
}
```

Leaflet fills in the `{…}` for every square it needs:

| Placeholder | Meaning                                                                    |
| ----------- | -------------------------------------------------------------------------- |
| `{z}`       | Zoom level. 5 ≈ all of India; 14 ≈ single streets.                         |
| `{x}` `{y}` | Column and row of the square at that zoom.                                 |
| `{s}`       | `a`, `b` or `c`: three copies of the server, so the browser downloads in parallel. |
| `?key=`     | Our LocationIQ key, from `.env` through `src/config/env.ts`.               |

`streets` and `dark` are two LocationIQ map styles. `r` means *raster* (PNG pictures).

`attribution` is the credit line in the corner. LocationIQ and OpenStreetMap require it.

### Dark map in dark mode

```ts
const theme = useThemeStore(selectResolvedTheme) // 'light' | 'dark'
<TileLayer url={TILE_URLS[theme]} … />
```

- `selectResolvedTheme` already exists in `src/stores/themeStore.ts`. It turns "light / dark / system" into what
  is **actually on screen**.
- We read it with a **selector**, so this component re-renders only when the resolved theme changes.
- Unlike `center`, `TileLayer`'s `url` **can** change later: react-leaflet notices the new value and calls Leaflet's
  `setUrl()`, which reloads the pictures in the other style.
- `Record<'light' | 'dark', string>` makes TypeScript check that both themes have a URL.

---

## 5. Price bubbles: `divIcon`

A `<Marker>` normally shows Leaflet's blue pin *image*. `divIcon` makes the icon out of **our own HTML** instead:

```ts
const BUBBLE_CLASSES = 'absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border px-2.5 py-1 …'

function bubbleIcon(text: string, isSelected = false) {
  const colours = isSelected ? 'border-primary bg-primary text-primary-foreground' : 'bg-background text-foreground'
  return divIcon({ className: '', iconSize: [0, 0], html: `<span class="${cn(BUBBLE_CLASSES, colours)}">${text}</span>` })
}
```

| Setting           | Why                                                                         |
| ----------------- | --------------------------------------------------------------------------- |
| `className: ''`   | Removes Leaflet's default white square behind a `divIcon`.                  |
| `iconSize: [0,0]` | The icon box is a dot sitting exactly on the ride's point.                  |
| `html`            | The bubble itself.                                                          |

**Centring:** the box is 0×0 on the point, so the text would hang off to the right. `absolute -translate-x-1/2
-translate-y-1/2` moves the bubble back by half of its own width and height, so its middle sits on the point,
whatever the length of the price.

**Why Tailwind classes work inside a string:** Tailwind reads our `.tsx` files as plain text and creates CSS for
every class name it finds, even inside a string. `bg-background` and `text-foreground` follow dark mode by
themselves.

**`html` is raw HTML.** React normally makes text safe; this string goes into the page as it is. So it only holds
values **we** produce (a price formatted from a number, or "3 rides"), never text a user typed, like a place name.
Place names go in `title`, which Leaflet sets as plain text.

The marker for one ride:

```tsx
function RideMarker({ ride, isSelected, onSelect }: RideMarkerProps) {
  return (
    <Marker
      position={[ride.originLat, ride.originLng]}
      icon={bubbleIcon(formatFare(ride.estimatedCost), isSelected)}
      zIndexOffset={isSelected ? 1000 : 0}
      title={`${ride.originLabel} → ${ride.destLabel}`}
      eventHandlers={{ click: () => onSelect(ride.id) }}
    />
  )
}
```

- `position`: where the ride starts. Leaflet always wants **[latitude, longitude]**.
- `zIndexOffset`: the selected bubble is drawn above its neighbours.
- `title`: the tooltip on hover.
- `eventHandlers={{ click }}`: react-leaflet's way to listen to Leaflet events (section 8).

It's a small component because it's used in **two places**: inside the cluster, and once more for the selected ride.

---

## 6. Clustering: `MarkerClusterGroup`

```tsx
<MarkerClusterGroup iconCreateFunction={clusterIcon} showCoverageOnHover={false}>
  {rides
    .filter((ride) => ride.id !== selectedRide?.id)
    .map((ride) => (
      <RideMarker key={ride.id} ride={ride} isSelected={false} onSelect={onSelect} />
    ))}
</MarkerClusterGroup>
```

When bubbles are close together on screen (within 80px), the group replaces them with **one** bubble showing how
many there are. Zoom in, and they split apart. Click a group, and the map zooms in to it.

- `iconCreateFunction={clusterIcon}`: how a group looks. We reuse `bubbleIcon`, so groups look like our other bubbles:
  ```ts
  function clusterIcon(cluster: Readonly<{ getChildCount: () => number }>) {
    return bubbleIcon(`${cluster.getChildCount()} rides`)
  }
  ```
  The parameter type only describes the one method we use. That's enough for TypeScript and avoids importing the
  cluster library's types.
- `showCoverageOnHover={false}`: turns off the blue outline the library draws on hover.
- **Rides at exactly the same spot** (picked as the same place) can never split by zooming. The library
  handles that: clicking them **spreads them out in a circle** ("spiderfy").

**History:** the first fix for "3 rides but 1 bubble" was our own `groupByStart` function. It only merged rides at
the *exact* same point. Clustering does that **and** merges rides that are merely close together, so
`groupByStart` was deleted.

**Why the selected ride is outside the group:** if the picked ride starts where two others do, it would hide
inside "3 rides". So the group gets every ride **except** the selected one, and the selected one is drawn on its
own (section 9).

---

## 7. Picking a ride: state in the page

The list (left) and the map (right) both need to know which ride is picked. Their nearest shared parent is the
page, so the state lives there. This is called **lifting state up**:

```tsx
const [selectedId, setSelectedId] = useState<string | null>(null)
const selectedRide = data?.find((ride) => ride.id === selectedId)
const toggleSelected = (id: string) => setSelectedId((current) => (current === id ? null : id))
```

- **Store the id, find the ride.** If a new search doesn't include that ride, `find` gives `undefined` and the map
  stops showing its route without any extra code. (`selectedRide` is a *derived* value.)
- **Toggle.** Picking the same ride again un-picks it.
- **`(current) => …`** is the *updater* form of `setState`: React passes the latest value. It's safer than reading
  `selectedId` directly when a click could happen before the next render.
- `toggleSelected` is a named function because **two** components use it (the list and the map).
- Plain `useState`, not Zustand: both users are children of this one page (see the order in `CLAUDE.md`:
  "one component / page → `useState`").

---

## 8. Card ↔ map, both ways

### Card → map (`SearchResults.tsx`)

```tsx
<Button variant="outline" aria-pressed={isSelected} onClick={() => onSelect(ride.id)}>
  <MapPin data-icon="inline-start" />
  {isSelected ? 'Hide route' : 'Show on map'}
</Button>
```

- `onSelect` comes down from the page: page → `SearchResults` → `RideResultCard`.
- `aria-pressed` tells screen readers the button is an on/off toggle.
- The picked card gets a ring: `<Card className={cn(isSelected && 'ring-2 ring-primary')}>`.

### Map → card (`RidesMap.tsx` + `SearchResults.tsx`)

The bubble calls the **same** `onSelect` (`eventHandlers={{ click: () => onSelect(ride.id) }}`). The card then
needs to scroll into view, because it may be far down the list:

```tsx
const cardRef = useRef<HTMLDivElement>(null)

useEffect(() => {
  if (isSelected) cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
}, [isSelected])

<Card ref={cardRef} …>
```

- **`useRef`** gives us the card's real DOM element (`cardRef.current`). React 19 lets `ref` be passed like any
  other prop, and shadcn's `Card` hands it to its `<div>`.
- **`useEffect`** runs *after* React has updated the page. Scrolling is a side effect on the real page, so it goes here.
- `block: 'nearest'` = scroll only as much as needed. If the card is already visible (you just clicked its
  button), nothing moves.

---

## 9. The road route

When a ride is picked, the map shows a line from its start to its destination:

```tsx
// RidesMap.tsx
{selectedRide && (
  <>
    <RideMarker ride={selectedRide} isSelected onSelect={onSelect} />
    <RoutePath ends={selectedRide} road={roadRoute.data} endLabel={selectedRide.destLabel} />
  </>
)}

// MapView.tsx (shared)
export function RoutePath({ ends, road, endLabel }: RoutePathProps) {
  return (
    <>
      <Polyline positions={road ?? straightLine(ends)} pathOptions={road ? ROAD_STYLE : STRAIGHT_STYLE} />
      <PlaceDot position={[ends.destLat, ends.destLng]} label={endLabel} />
    </>
  )
}

export function PlaceDot({ position, label, isStart = false }: PlaceDotProps) {
  return (
    <CircleMarker center={position} radius={7} pathOptions={isStart ? START_STYLE : END_STYLE}>
      <Tooltip permanent direction="top" offset={[0, -8]}>
        {label}
      </Tooltip>
    </CircleMarker>
  )
}
```

`RoutePath` doesn't fetch the road itself: the parent calls `useRoadRoute` and passes `road` down, because the parent
also needs the road to zoom the map (section 10).

- **`<Polyline>`** draws a line through a list of points.
  - While the road line is loading (or if the request fails): `straightLine(ride)`, a **dashed** line between the two ends.
  - When it arrives: the **road** line, solid.
- **`<CircleMarker>`** (inside `PlaceDot`) is a drawn circle (no image) at the destination. The driver's start dot uses
  the same component with `isStart` (hollow). `<Tooltip permanent>` always shows its
  name. A popup would need a click.
- **Styles:** `className: 'stroke-primary'` / `'fill-primary stroke-background'` are Tailwind classes. CSS classes beat the
  colours Leaflet writes on the SVG, so the line follows our theme. `dashArray: '6 8'` = 6px line, 8px gap.

### Asking LocationIQ for the road: `placesApi.ts`

```ts
export async function getRoadRoute(ends: RouteEnds, signal?: AbortSignal): Promise<RoadRoute> {
  const coordinates = `${ends.originLng},${ends.originLat};${ends.destLng},${ends.destLat}`
  const { data } = await axios.get(`https://us1.locationiq.com/v1/directions/driving/${coordinates}`, {
    params: { key: env.locationIqKey, overview: 'full', geometries: 'geojson' },
    signal,
  })
  return roadRouteSchema.parse(data)
}
```

- It sits in `features/shared/places/` next to `searchPlaces`, because it's a LocationIQ request (and the driver's
  pages can reuse it).
- **Longitude first** in this URL! The Directions API uses `lng,lat;lng,lat`, the opposite of Leaflet.
- `overview: 'full'` = every bend of the road, not a simplified line. `geometries: 'geojson'` = the points come as
  a plain list of numbers.
- Plain `axios`, not our `api()`, for the same reason as `searchPlaces`: it's not our backend.

### Checking and reshaping the answer: `placesSchema.ts`

```ts
export const roadRouteSchema = z
  .object({
    routes: z
      .array(z.object({ geometry: z.object({ coordinates: z.array(z.tuple([z.number(), z.number()])) }) }))
      .min(1),
  })
  .transform(({ routes }) => routes[0].geometry.coordinates.map(([lng, lat]): [number, number] => [lat, lng]))

export type RouteEnds = { originLat: number; originLng: number; destLat: number; destLng: number }
```

- The answer has a list of `routes`, best first. We keep only `routes[0].geometry.coordinates`.
- `z.tuple([z.number(), z.number()])` = "exactly two numbers".
- `.transform` **flips each point** from `[lng, lat]` (GeoJSON order) to `[lat, lng]` (Leaflet order), so the rest of
  the app never sees the flipped order.
- `RouteEnds` is a request type we build ourselves, so it's a plain TS type. A `Ride` has these four fields, so
  TypeScript lets us pass a whole ride where `RouteEnds` is expected (*structural typing*).

### When to ask: `useRoadRoute.ts`

```ts
export function useRoadRoute(ends: RouteEnds | undefined) {
  return useQuery({
    queryKey: QUERY_KEYS.roadRoute(ends && [ends.originLat, ends.originLng, ends.destLat, ends.destLng]),
    queryFn: ends ? ({ signal }) => getRoadRoute(ends, signal) : skipToken,
    staleTime: Infinity,
  })
}
```

- **`skipToken`**: no ride picked = no request, the same trick as `useSearchRides`.
- **The key holds only the four numbers**, not the whole ride, so two rides on the same route share one answer.
- **`staleTime: Infinity`**: roads don't move. Picking the same ride again uses the cached line, with no new request.
- The key lives in `QUERY_KEYS` like every other key: `roadRoute: (ends: unknown) => ['road-route', ends]`.

---

## 10. Moving the map: `FitBounds`, `useMap()` and `useMemo`

`MapContainer` reads `center` and `zoom` **only once**. Changing them later does nothing. To move the map after
that, we talk to Leaflet's own map object. The shared `FitBounds` does it:

```tsx
export function FitBounds({ points }: Readonly<{ points: LatLng[] }>) {
  const map = useMap()

  useEffect(() => {
    if (points.length > 0) map.fitBounds(points, { padding: [48, 48], maxZoom: 14 })
  }, [map, points])

  return null
}
```

1. **`useMap()`** gives the Leaflet map. It only works **inside** `<MapContainer>`, which is why this is a small
   child component placed inside `<MapView>`.
2. **`useEffect`** runs after render, and again whenever `points` changes.
3. **`fitBounds`** zooms and pans so every point fits. `padding` keeps them off the edges; `maxZoom: 14` stops a
   single point from zooming to street level.
4. **`return null`**: it draws nothing; it only steers the map.

Each map decides **which** points to fit, with `useMemo`:

```tsx
// RidesMap.tsx
const points = useMemo(
  (): LatLng[] =>
    selectedRide
      ? (roadRoute.data ?? straightLine(selectedRide))
      : rides.map((ride) => [ride.originLat, ride.originLng]),
  [rides, selectedRide, roadRoute.data],
)
…
<FitBounds points={points} />
```

- a new search → fit **all rides**;
- a ride picked → fit its **start + destination**;
- the road line arrives → fit the **whole road** (roads can bend outside the straight line);
- un-picked → back to **all rides**.

**Why `useMemo`?** An effect re-runs when a value in its list is a **new object**, even with the same numbers
inside. Without `useMemo`, `points` would be a new array on *every* render (say, when the search button stops
spinning), so the map would jump back every time, even after you dragged it. `useMemo` keeps the **same array**
until one of `[rides, selectedRide, roadRoute.data]` really changes.

---

## 11. The page layout

```tsx
{params ? (
  <div className="grid items-start gap-6 lg:grid-cols-2">
    {results}
    <RidesMap rides={data ?? []} selectedRide={selectedRide} onSelect={toggleSelected} />
  </div>
) : (
  <StartSearch />
)}
```

- **Hidden until the first search.** `params` is `null` until the rider searches, so it doubles as "has searched
  yet?". Before that there's no map, so **no map pictures are downloaded**.
- `lg:grid-cols-2`: two equal columns from 1024px wide. On a phone they stack (list, then map).
- `items-start`: each column keeps its own height (the alert or empty box doesn't stretch to the map's height). The
  map's `sticky` needs it too.
- The cards changed to one per row (`grid gap-4`, no `xl:grid-cols-2`) because their column is half as wide now.

---

## 12. The driver's route preview

On **Post a ride** and **Edit ride**, a map sits next to the form and shows the route while the driver fills it in:

| Picked              | The map shows                                                   |
| ------------------- | --------------------------------------------------------------- |
| Nothing yet         | A dashed "See your route here" box (no map, no pictures loaded) |
| Only From (or To)   | One dot with the place name, zoomed to it                       |
| From and To         | Hollow start dot, the road route, filled end dot, zoomed to fit |
| Editing a ride      | The saved route, right away                                     |

### First, a move: `features/shared/map/`

The project rule: **a driver module may never import from `rider/`**. The rider's `RidesMap` already had the map box,
the tiles, the zoom-to-fit and the route line. Copying them would mean two copies to keep in step, so the parts
**both** roles use moved to a shared module (it was created only now, when a second role needed it):

| Moved to `shared/map/`         | Was in `RidesMap.tsx` as                           |
| ------------------------------ | -------------------------------------------------- |
| `MapView`                      | `MapContainer` + `TileLayer` + tile URLs + theme   |
| `FitBounds`                    | `FitMap` (now takes ready-made `points`)           |
| `RoutePath`, `PlaceDot`        | the `Polyline` + destination `CircleMarker`        |
| `straightLine`, `LatLng` (`map.ts`) | the same, now with a test                     |

What stayed in `RidesMap`: the price bubbles, the clusters and the picked-ride logic. Only the rider has those.

### Reading the form's places: two `form.Subscribe`s (`RideForm.tsx`)

The places live **inside the form** (TanStack Form), so the map reads them the project's way, with `form.Subscribe`:

```tsx
<div className="grid gap-6 lg:grid-cols-2">
  <Card>…the form…</Card>

  <form.Subscribe selector={(state) => state.values.origin}>
    {(origin) => (
      <form.Subscribe selector={(state) => state.values.destination}>
        {(destination) => <RoutePreviewMap origin={origin} destination={destination} />}
      </form.Subscribe>
    )}
  </form.Subscribe>
</div>
```

**Why two, one inside the other?** `Subscribe` re-renders when what the selector returns is **not `===`** the last
value. We read its source to check: the default compare is `a === b`. A selector like
`(state) => [state.values.origin, state.values.destination]` builds a **new array** every time, and a new array is
never `===` the old one, so the map would re-render on every keystroke in the fare box. One value per selector
returns the same `Place` object until that field really changes.

**Layout:** `lg:grid-cols-2` puts the map beside the form on wide screens. There's no `items-start` this time, so
the map stretches to the form's height. `min-h-80` keeps it 320px tall when stacked on a phone.

### The preview itself: `RoutePreviewMap.tsx`

```tsx
const ends = useMemo(
  () =>
    origin && destination
      ? { originLat: origin.lat, originLng: origin.lng, destLat: destination.lat, destLng: destination.lng }
      : undefined,
  [origin, destination],
)
const road = useRoadRoute(ends)

const points = useMemo((): LatLng[] => {
  if (ends) return road.data ?? straightLine(ends)
  const place = origin ?? destination
  return place ? [[place.lat, place.lng]] : []
}, [ends, road.data, origin, destination])
```

- **`ends`**: a `Place` has `lat`/`lng`, but the road request wants `RouteEnds` (`originLat`…). We build it only when
  **both** places are picked. `useMemo` keeps it the same object, because `points` depends on it.
- **`useRoadRoute(ends)`**: the same hook the rider uses. `undefined` = no request (`skipToken`). Picking the same two
  places again costs nothing (`staleTime: Infinity`).
- **`points`**: the road (or the straight line while it loads), or the one picked place.

Then:

```tsx
if (!origin && !destination) return <Empty …>See your route here</Empty>

return (
  <MapView className="min-h-80">
    {origin && <PlaceDot position={[origin.lat, origin.lng]} label={origin.label} isStart />}
    {destination &&
      (ends ? (
        <RoutePath ends={ends} road={road.data} endLabel={destination.label} />
      ) : (
        <PlaceDot position={[destination.lat, destination.lng]} label={destination.label} />
      ))}
    <FitBounds points={points} />
  </MapView>
)
```

- **Hooks first, early `return` after.** React needs the same hooks in the same order on every render, so both
  `useMemo`s and `useRoadRoute` come **before** the `if (…) return`.
- **No map until a place is picked**, like Find a ride before the first search: no pictures downloaded for nothing.
- Place names go in `<Tooltip>` as normal React text, which React makes safe. (Only the rider's bubbles use raw
  `html`, and those hold prices only.)
- **Edit ride** needs nothing extra: `toRideFormValues` already turns the saved ride into two `Place`s with labels,
  so the preview shows the saved route on first render.

---

## 13. Problems we hit (and why)

| What we saw | Why | Fix |
| --- | --- | --- |
| Grey map, but zoom buttons and credit showed | Map box fine, **pictures** missing: the free OpenStreetMap tile server answered **403 Forbidden** (it only serves light use) | Tiles from LocationIQ with our key |
| 3 rides found, 1 bubble | All three started at the **same point**, so the bubbles sat exactly on top of each other | First `groupByStart`, then clustering (section 6) |
| "So many API calls" in Network | They are **map pictures**, not API calls. The name column only shows the end of `…/z/x/y.png`, so `1779.png` repeats for different squares. `(disk cache)` / 0 B rows never went to the internet | Nothing wrong. Hiding the map before the first search saved the India-view pictures |
| Road line sometimes **dashed**, sometimes solid | First time: the dashed straight line is drawn, then the road arrives and react-leaflet calls Leaflet's `setStyle(ROAD_STYLE)`. `setStyle` **merges**, and `ROAD_STYLE` doesn't mention `dashArray`, so the old dashes stay. A cached road is solid from the start | `key={road ? 'road' : 'straight'}` on the `Polyline`: a new `key` makes React drop the old line and create a fresh one |
| `Module "leaflet" has no exported member 'MarkerCluster'` | The cluster types aren't exported from `leaflet` directly | Describe only what we use: `{ getChildCount: () => number }` |

Two gotchas we avoided on purpose:

- **Leaflet's default `Marker` pin image breaks with Vite** (the image path goes missing). We never use it: every
  marker is a `divIcon` or a `CircleMarker`.
- **Leaflet's z-indexes** would cover dropdowns: `isolate` on the map box (section 4).

---

## 14. Words you met in this step

| Word | Plain meaning |
| --- | --- |
| **Tile** | One 256×256 map picture. The map is a puzzle of them. |
| **Zoom level** | How close you are. Each level splits every tile into 4 smaller-area tiles. |
| **Raster / vector** | Raster = ready-made pictures (what we use). Vector = drawing instructions the browser paints. |
| **Marker** | Something pinned to one point on the map. |
| **`divIcon`** | A marker icon made from HTML instead of an image. |
| **Polyline** | A line through a list of points. |
| **Cluster** | One bubble standing in for several nearby markers. |
| **Spiderfy** | Spreading out markers that sit on the exact same point when you click their cluster. |
| **Bounds / `fitBounds`** | The smallest box around some points / "move and zoom the map to show that box". |
| **Geocoding / routing** | Name → numbers / numbers → a road path between them. |
| **GeoJSON** | A standard JSON format for map shapes. Points are `[longitude, latitude]`. |
| **Lifting state up** | Putting state in the nearest shared parent so two siblings can use it. |
| **Derived value** | Computed from other state each render (`selectedRide`), never stored separately. |
| **`useRef`** | A box that keeps a value (here: a DOM element) between renders without causing re-renders. |
| **Peer dependency** | "This package expects you to already have X installed, in this version range." |
| **Structural typing** | TypeScript checks the *shape*: anything with those fields fits the type. |
| **`useMemo`** | "Remember this value; rebuild it only when these inputs change." Keeps the same object between renders. |
| **Rules of hooks** | Call hooks at the top, in the same order every render: never after an early `return` or inside an `if`. |
| **Stacking context** | A group of layers whose `z-index` only counts among themselves (`isolate`). |

---

## 15. Try it yourself

1. **Watch the tiles.** DevTools → Network, filter `tiles`. Search a route, then zoom once. Count the new
   pictures. Zoom back out: the old ones come from `(disk cache)`.
2. **Switch the theme.** Change light/dark in the app while the map is open. Watch the tile URLs change from
   `/streets/` to `/dark/`.
3. **See the clusters.** Search a route with several rides and zoom out with the `−` button until bubbles merge
   into "N rides". Click one.
4. **See the road request.** Filter Network by `directions`, then click "Show on map". Open the request's
   **Response** tab and find `routes[0].geometry.coordinates`. Are the numbers `[lng, lat]`? (Ahmedabad's
   longitude ≈ 72, latitude ≈ 23.) Click "Show on map" on the same ride again: no new request (`staleTime: Infinity`).
5. **Break the road request.** In `placesApi.ts`, change `driving` to `drivingg` for a moment. The line stays dashed
   (the straight-line fallback). Put it back.
6. **Look in Query Devtools.** After picking a ride, find the `["road-route", [...]]` query and its four numbers.
7. **Driver preview.** Open **Post a ride**. Pick only From: one hollow dot. Pick To: the route appears. Type in
   the fare box and watch **React DevTools → Highlight updates**: the map doesn't flash, thanks to the two
   single-value `Subscribe`s.
