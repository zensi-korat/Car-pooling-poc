# Driver: My Rides (cards, tabs, confirm dialogs and a side panel)

This page lets a driver see the rides they posted, cancel or complete them, and see who booked a seat.
It uses 4 endpoints:

| Endpoint | What it does | Where it is used |
|---|---|---|
| `GET /api/rides/mine` | All my rides, every status (paginated, max 50 per page: we fetch every page) | the list |
| `PATCH /api/rides/{id}/cancel` | Cancel a ride (its bookings are cancelled too) | "Cancel ride" button |
| `PATCH /api/rides/{id}/complete` | Close a ride for good | "Mark completed" button |
| `GET /api/rides/{id}/bookings` | Who booked this ride | "Riders" side panel |

---

## Step 0: the big picture (read this first)

Every module in this app is built in the **same layers**. Data travels like this:

```
Server  ──►  api/ridesApi.ts   ──►  hooks/useMyRides.ts  ──►  pages/DriverRidesPage.tsx  ──►  components/MyRidesList.tsx
             (the HTTP call +        (TanStack Query:          (thin: reads the URL,          (draws everything)
              Zod check)              caching, loading)          calls the hook)
```

And the rules ("may I cancel?") live apart from the drawing, in `lib/`, so they can be tested.

### All the files, grouped

**New module: `src/features/driver/rides/`**

| File | Layer | In one sentence |
|---|---|---|
| `api/ridesSchema.ts` | api | Zod shape of "a booking, as the driver sees it" |
| `api/ridesApi.ts` | api | The 4 request functions. Nothing else in the app writes these URLs |
| `hooks/useMyRides.ts` | hooks | Fetches my rides |
| `hooks/useRideBookings.ts` | hooks | Fetches one ride's bookings, only while the panel is open |
| `hooks/useCancelRide.ts` | hooks | Sends "cancel", then refreshes the list |
| `hooks/useCompleteRide.ts` | hooks | Sends "complete", then refreshes the list |
| `lib/rides.ts` | lib | Rules: which buttons to show, and how to sort a tab |
| `lib/filters.ts` | lib | Reads the chosen tab from the URL, safely |
| `lib/__tests__/*.test.ts` | lib | Tests for the two files above |
| `components/MyRidesList.tsx` | UI | Tabs + ride cards + skeletons + empty states |
| `components/RideActions.tsx` | UI | The Cancel / Complete buttons with their confirm dialogs |
| `components/RideBookingsSheet.tsx` | UI | The "Riders" side panel |

**New shared files (used by more than one place)**

| File | Why it's shared |
|---|---|
| `features/shared/rides/api/rideSchema.ts` | The Ride shape: admin **and** driver use it (moved from admin) |
| `features/shared/bookings/api/bookingSchema.ts` | The Booking shape: driver now, rider next |
| `lib/format.ts` (+ test) | `formatDateTime`, `formatFare`: admin table **and** driver cards |
| `lib/text.ts` → `initials()` (+ test) | Sidebar avatar **and** riders panel (moved from `DashboardLayout`) |
| `components/badges.tsx` | New `RideStatusBadge` and `BookingStatusBadge` |
| `components/ui/tabs, alert-dialog, progress, empty` | shadcn components added with the CLI |

**Small edits**: `pages/driver/DriverRidesPage.tsx` (new page), `routes/AppRoutes.tsx` (new route),
`layouts/DashboardLayout.tsx` (sidebar item), and the admin rides files (now import the shared schema).

### Suggested reading order

1. `shared/rides/api/rideSchema.ts` → 2. `driver/rides/api/ridesApi.ts` → 3. the 4 hooks →
4. `lib/rides.ts` + its test → 5. `DriverRidesPage.tsx` → 6. `MyRidesList.tsx` → 7. `RideActions.tsx` →
8. `RideBookingsSheet.tsx`.

---

## Step 1: moving the Ride schema to `features/shared/`

Before, `rideSchema` lived in `features/admin/rides/api/ridesSchema.ts`. Now the driver needs it too.
Our rule (CLAUDE.md) says: **a role folder never imports from another role's folder**. Driver code importing
from `admin/` would tie the two together. So the shape moves to a neutral place:

```
features/shared/rides/api/rideSchema.ts     rideStatusSchema, rideVehicleSchema, rideSchema   ← both use
features/admin/rides/api/ridesSchema.ts     adminRideSchema = rideSchema.extend({ driver })   ← admin extra
```

`.extend()` means "the same object, plus these fields". The admin list also sends the driver's name, so
admin adds it on top. The base is written once and never copied.

The same idea for bookings, done **ahead of time** because the rider pages need it next:

```ts
// shared/bookings/api/bookingSchema.ts: what every booking has
bookingSchema = z.object({ id, status, costShare, createdAt })

// driver/rides/api/ridesSchema.ts: what the DRIVER also gets
rideBookingSchema = bookingSchema.extend({
  riderName: z.string(),
  riderContact: z.object({ name: z.string(), phone: z.string() }).nullish(),
  cancelledAt: z.string().nullable(),
})
```

- `.nullable()` = the field is always there, but may be `null`.
- `.nullish()` = it may be `null` **or missing**. Swagger says the phone is "only included for CONFIRMED
  bookings", without saying whether it's missing or `null`, so we accept both.

⚠️ This bookings shape comes from Swagger's text, not a real response yet. If it's wrong, the panel shows a
friendly error and the console shows which field didn't match.

---

## Step 2: small shared helpers

### `lib/format.ts`

The admin table had two `Intl` formatters inside it. The driver cards need the same ones, so they moved
here and became functions:

```ts
formatDateTime('2026-11-12T04:00:00.000Z')  // "12 Nov 2026, 9:30 am": always India time
formatFare('1200.00')                         // "₹1,200": the server sends money as text, never a float
```

The `Intl...Format` objects are created **once, outside the functions**. Creating them is slow-ish, and
formatting is fast.

### `initials()` in `lib/text.ts`

`"Dara Driver"` → `"DD"`. It was a private function inside `DashboardLayout.tsx`. The riders panel needs it
too, so it moved to `lib/` and got a test. This is the "second place" rule: make it shared the moment a
second user appears, not before.

### Badges in `components/badges.tsx`

```ts
const RIDE_STATUS_TONES: Record<RideStatus, Tone> = { SCHEDULED: 'blue', COMPLETED: 'green', CANCELLED: 'red' }
```

`Record<RideStatus, Tone>` makes TypeScript check **every** status has a colour. If the server adds a status
to `rideStatusSchema` one day, this line turns red until you pick a colour.

---

## Step 3: the API file (`api/ridesApi.ts`)

Four small functions. Each one is a URL + a Zod schema:

```ts
const ridesPageSchema = pageSchema(rideSchema)   // { items, total, page, pageSize }

export function listMyRides(signal?: AbortSignal): Promise<Ride[]> {
  return fetchAllPages((page) =>
    api('/api/rides/mine', { params: { page, pageSize: 50 }, signal, schema: ridesPageSchema }),
  )
}

export function cancelRide(id: string): Promise<Ride> {
  return api(`/api/rides/${id}/cancel`, { method: 'PATCH', schema: rideSchema })
}
```

- `pageSchema(rideSchema)` is built **once at the top** of the file, not on every call.
- **Why fetch every page?** The server now sends rides in pages (50 at most), but the tabs and their counts need
  *all* rides, and the server can't filter by status. So `listMyRides` asks for page 1, 2, 3… until it has
  `total` rides, and still returns one plain `Ride[]`. Because the return type didn't change, the hook, the page
  and the Edit page didn't need a single change.
- **`fetchAllPages`** (in `src/services/api/page.ts`) is that loop. It started inside `listMyRides`; when the
  rider's `GET /api/bookings/mine` got paginated too, it became the *second* user, so it moved to a shared helper.
  You hand it "how to fetch page N" as a small function `(page) => api(...)`, and it calls it with 1, 2, 3…
  It stops once it has `total` rows, or at an empty page (a ride deleted mid-way), so it can never run forever.
  Tests: `src/services/api/__tests__/page.test.ts`.
- `signal` lets TanStack Query cancel the request if you leave the page before it finishes.
- The comment above each function lists the server's errors (403, 409…). It's documentation for you later.

---

## Step 4: the hooks (TanStack Query)

### Reading data: `useQuery`

```ts
export function useMyRides() {
  return useQuery({
    queryKey: ['driver', 'rides'],
    queryFn: ({ signal }) => listMyRides(signal),
  })
}
```

The **query key** is the name of this data in the cache. Our keys form a tree:

```
['driver', 'rides']                       ← my rides
['driver', 'rides', rideId, 'bookings']   ← one ride's bookings
```

### Fetching only when needed: `enabled`

```ts
export function useRideBookings(rideId: string, enabled: boolean) {
  return useQuery({ queryKey: [...], queryFn: ..., enabled })
}
```

Every ride card has a Riders panel. Without `enabled`, opening the page would send one bookings request
**per ride**. With `enabled: open`, the request goes out only when you open that panel.

### Changing data: `useMutation`

```ts
export function useCancelRide() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: cancelRide,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['driver', 'rides'] }),
  })
}
```

- `onSettled` runs after the request, whether it **succeeded or failed**.
- `invalidateQueries({ queryKey: ['driver', 'rides'] })` says "this data is old, fetch it again". It matches
  by **prefix**, so it also refreshes every `['driver', 'rides', id, 'bookings']`. That matters: cancelling a
  ride also cancels its bookings, so the panel must refresh too.

---

## Step 5: the rules (`lib/rides.ts`)

The server refuses some actions (409). Good UX = **don't show a button that will fail**.
So we copy the server's two rules into a pure function:

| Action | Server rule |
|---|---|
| Cancel | only before the **day** of departure starts, in India (00:00 IST) |
| Complete | only once the departure **time** has passed |

```ts
const istDayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })

export function getRideActions(ride: Ride, now: Date) {
  if (ride.status !== 'SCHEDULED') return { canCancel: false, canComplete: false }
  const departure = new Date(ride.departureTime)
  return {
    canCancel: istDayFormat.format(now) < istDayFormat.format(departure),
    canComplete: now >= departure,
  }
}
```

**The `en-CA` trick:** Canada's locale writes dates as `2026-11-20`. Text in that form sorts like dates, so
`'2026-11-19' < '2026-11-20'` compares **days in India**, even if the laptop is in another time zone.

**Why `now` is a parameter** instead of calling `new Date()` inside: the test can pass any moment it wants
("one minute after midnight IST") and get a predictable answer. See `lib/__tests__/rides.test.ts`.

So a ride goes through three phases:

```
earlier days          departure day, before leaving      after leaving
[Cancel]              (no buttons + a hint)                [Mark completed]
```

### `ridesForTab`

```ts
export function ridesForTab(rides: Ride[], status: RideStatus): Ride[] {
  const direction = status === 'SCHEDULED' ? 1 : -1
  return rides
    .filter((ride) => ride.status === status)
    .sort((a, b) => direction * a.departureTime.localeCompare(b.departureTime))
}
```

- Upcoming: soonest first (`direction = 1`). A ride that already left and needs "Mark completed" comes first.
- Completed and Cancelled: newest first (`-1` flips the order).
- ISO dates (`2026-11-20T04:00…`) sort correctly as plain text, so `localeCompare` is enough.
- `.filter()` makes a new array first, so `.sort()` never changes the cached data.

### `lib/filters.ts`: the tab in the URL

```ts
export const DEFAULT_TAB: RideStatus = 'SCHEDULED'

export function readMyRideFilters(params: URLSearchParams): { status?: RideStatus } {
  return { status: rideStatusSchema.options.find((s) => s === params.get('status') && s !== DEFAULT_TAB) }
}
```

The same pattern as the admin filters: `?status=COMPLETED` → that tab; anything unknown → `undefined`.
The default tab is kept **out** of the URL, so `/driver/rides` stays short.

---

## Step 6: the page, the route and the sidebar

```tsx
export function DriverRidesPage() {
  const { filters, setFilters } = useListParams(readMyRideFilters)
  const { data, isError, error } = useMyRides()
  ...
  <MyRidesList
    rides={data}
    status={filters.status ?? DEFAULT_TAB}
    onStatusChange={(status) => setFilters({ status: status === DEFAULT_TAB ? undefined : status })}
  />
}
```

- `useListParams` is the same URL hook the admin lists use. We only use its filters part (no pages here).
- `filters.status ?? DEFAULT_TAB`: `??` means "if it's `undefined`, use this instead".
- The page stays **thin**: it gets data and passes it down. The drawing happens in `MyRidesList`.

Then two one-line additions:

```tsx
// AppRoutes.tsx, inside <RoleRoute role="DRIVER">
<Route path="/driver/rides" element={<DriverRidesPage />} />

// DashboardLayout.tsx, NAV_ITEMS
{ to: '/driver/rides', label: 'My Rides', Icon: Route, role: 'DRIVER' },
```

---

## Step 7: the list (`components/MyRidesList.tsx`)

This file holds 5 small components, top to bottom: `MyRidesList` → `RideCards` → `RideCard`, plus
two drawing helpers, `RouteLine` and `InfoTile`. They're only used here, so they stay in one file.

### Tabs

```tsx
<Tabs value={status} onValueChange={handleTabChange}>
  <TabsList>
    {TABS.map((tab) => <TabsTrigger value={tab.status}>{tab.label} <count/></TabsTrigger>)}
  </TabsList>
  {TABS.map((tab) => (
    <TabsContent value={tab.status}>
      <RideCards rides={rides && ridesForTab(rides, tab.status)} ... />
    </TabsContent>
  ))}
</Tabs>
```

- `TABS` is a **static list outside the component**: label, icon and empty-state text for each tab.
  Adding a tab = one more entry.
- `value` + `onValueChange` make it a **controlled** component: React (the URL, really) decides which tab is
  open, and the Tabs only report clicks. That's why the tab survives a refresh.
- `rides && ridesForTab(...)`: if `rides` is still `undefined` (loading), pass `undefined` along. Otherwise
  pass the sorted tab.
- `handleTabChange` receives a plain `string`. We look it up in `TABS` instead of writing
  `value as RideStatus`, which would just *tell* TypeScript to trust us.

### `RideCards`: the three states

```tsx
if (!rides) return <skeletons/>            // loading
if (rides.length === 0) return <Empty/>    // nothing in this tab
return <grid of RideCard/>                 // data
```

**Early returns** read better than nested `? :`.

### `RideCard`

Built from shadcn's Card parts: `CardHeader` (date + badge in `CardAction`), `CardContent`
(route, fare, two tiles), `CardFooter` (buttons).

```tsx
const { canCancel, canComplete } = getRideActions(ride, now)
const booked = ride.totalSeats - ride.seatsAvailable
...
{canComplete && <CompleteRideButton ride={ride} />}
{canCancel && <CancelRideButton ride={ride} />}
```

`booked` is **derived** from data we already have. No state is needed.

The seats bar: `<Progress value={(booked / ride.totalSeats) * 100} />` (a percentage, 0-100).

### `useState(() => new Date())`: why not just `new Date()`?

React expects a component to be **pure**: same inputs → same output. `new Date()` is different every time
React redraws, so the linter warned us. The fix:

```ts
const [now] = useState(() => new Date())
```

The function inside `useState(...)` runs **only on the first render** ("lazy initial state"). After that,
`now` stays the same. Trade-off: if you keep the page open past a ride's departure, "Mark completed"
appears after a refresh.

---

## Step 8: the confirm dialogs (`components/RideActions.tsx`)

Cancel and Complete can't be undone, so both ask "are you sure?" first. The dialog is the same for both;
only the words change. So one private `ConfirmDialog` does the work, and two small buttons fill in the words:

```tsx
export function CancelRideButton({ ride }) {
  const cancel = useCancelRide()
  return (
    <ConfirmDialog
      Icon={Ban} variant="destructive" label="Cancel ride" title="Cancel this ride?"
      description={...}  dismissLabel="Keep ride"
      mutation={cancel}
      onConfirm={(close) => cancel.mutate(ride.id, { onSuccess: () => close('Ride cancelled') })}
    />
  )
}
```

Why two exported components and not one with `action="cancel"`? Each needs a **different hook**
(`useCancelRide` / `useCompleteRide`), and hooks can't be chosen with an `if`.

Inside `ConfirmDialog`, three details:

1. **Controlled `open`**: `const [open, setOpen] = useState(false)`. We need to close it ourselves, but only
   after the request succeeds.
2. **A plain `Button` to confirm**, not shadcn's `AlertDialogAction`. That one closes the dialog
   **immediately** on click. We want it to stay open with a spinner, and show the server's error inside it
   if the request fails.
3. **`mutation.reset()` when it closes**, so an old error isn't still showing next time you open it.

Two kinds of "on success":

| Where | Used for |
|---|---|
| In the hook: `onSettled` | Always refresh the data (any caller) |
| In the call: `mutate(id, { onSuccess })` | This screen's reaction: close the dialog, show a toast |

---

## Step 9: the riders panel (`components/RideBookingsSheet.tsx`)

A `Sheet` is a panel that slides in from the side. Good for "details of one thing" without leaving the list.

```tsx
const [open, setOpen] = useState(false)
const { data, isError, error } = useRideBookings(ride.id, open)   // fetch only when open
```

Choosing what to show with `let` + `if / else if`, the same pattern as `ListTable`:

```tsx
let content: ReactNode
if (isError) content = <FormAlert>…</FormAlert>
else if (!data) content = <skeletons/>
else if (data.length === 0) content = <Empty/>
else content = data.toSorted(...).map(...)
```

- `toSorted` (not `sort`) returns a **new** array and leaves the cached one alone.
- `Number(a.status === 'CANCELLED')` turns `true/false` into `1/0`, so confirmed riders (0) come first.
- `booking.riderContact?.phone`: `?.` means "if `riderContact` is missing, give `undefined` instead of
  crashing".
- `<a href="tel:+91…">`: on a phone, tapping it starts a call.

---

## Walkthrough: what happens when you click "Cancel ride"

1. `AlertDialogTrigger` opens the dialog (`open = true`).
2. You click **Cancel ride** → `cancel.mutate(ride.id, …)`.
3. `isPending` becomes `true` → spinner, both buttons disabled.
4. `cancelRide(id)` sends `PATCH /api/rides/{id}/cancel`; Zod checks the answer.
5. **Success** → per-call `onSuccess` → `close('Ride cancelled')` closes the dialog and shows the toast.
   **Failure** (e.g. 409) → the dialog stays open and shows the server's message.
6. Either way → `onSettled` invalidates `['driver', 'rides']` → the list refetches.
7. The ride's status is now CANCELLED → it moves from the Upcoming tab to the Cancelled tab, and the
   counts update. We didn't write any code for that: it's just the new data being drawn.

---

## New ideas in this module (quick glossary)

| Idea | Where | One line |
|---|---|---|
| `.extend()` | schemas | Same Zod object plus extra fields |
| `.nullish()` | `ridesSchema.ts` | `null` or missing are both OK |
| `enabled` | `useRideBookings` | Don't fetch until a condition is true |
| prefix invalidation | mutation hooks | `['driver','rides']` also refreshes everything under it |
| per-call `onSuccess` | `RideActions` | UI reaction for this one click |
| controlled component | Tabs, Dialog, Sheet | Our state decides open/closed, the component reports clicks |
| lazy `useState(() => …)` | `MyRidesList` | Run the function once, on the first render |
| pure function + `now` param | `lib/rides.ts` | Easy to test any moment in time |
| `en-CA` date format | `lib/rides.ts` | Days as `YYYY-MM-DD` text that compares correctly |
| `toSorted` | riders panel | Sort without changing the original array |
| `?.` optional chaining | riders panel | Safe access to something that might be missing |
| derived values | `booked` | Compute from props, don't store in state |

---

## Try it

1. Log in as a driver (e.g. Dara Driver) → sidebar **My Rides**.
2. Switch tabs and watch the URL change (`?status=COMPLETED`). Refresh: the tab stays.
3. Open **Riders** on a ride with booked seats. Check the Network tab: the bookings request is sent only now.
4. Cancel a future ride: read the warning, confirm, watch it move to the Cancelled tab.
5. Run the tests: `npx vitest run src/features/driver/rides`.

---

## Added later: the driver cancels one rider's booking

`PATCH /api/bookings/{id}/cancel` may be called by **the booking's rider or the ride's driver** (Swagger). The
rider already had a **Cancel booking** button on My Bookings; now the driver has one too, inside the **Riders**
sheet, next to each **confirmed** rider.

**Cancel ride vs cancel one booking:**

|                    | Cancel ride (card)                  | Cancel booking (Riders sheet)                    |
| ------------------ | ----------------------------------- | ------------------------------------------------ |
| Endpoint           | `PATCH /api/rides/{id}/cancel`      | `PATCH /api/bookings/{id}/cancel`                |
| Cancels            | the whole trip + every booking      | one rider's seat                                 |
| The ride afterwards | `CANCELLED`                        | still `SCHEDULED`; the seat is free again and the other riders' shares are recalculated |

### "Two roles need it → move it to `features/shared/`"

`cancelBooking()` used to live in the **rider's** `bookingsApi.ts`. The driver needs the very same request, and a
driver module may never import from the rider's folder. So, following the project rule, it **moved** to
`features/shared/bookings/api/bookingsApi.ts` (next to the shared `bookingSchema`), and both roles import it from
there.

The **hooks stay separate**, one per role, because each refreshes its own data afterwards:

| Hook                                       | Refreshes                                                         |
| ------------------------------------------ | ----------------------------------------------------------------- |
| rider: `useCancelBooking`                  | `['rider', 'bookings']` (My Bookings)                             |
| driver: `useCancelRideBooking`             | `['driver', 'rides']` (the card's seat count **and** the sheet's list, whose key `['driver', 'rides', rideId, 'bookings']` starts the same way) |

### When the button shows

The server's rule for cancelling a booking (ride `SCHEDULED`, before the departure day in India) is **the same**
as the ride's own cancel rule, which the card already works out as `canCancel` (`getRideActions`). So the card
simply passes it in:

```tsx
<RideBookingsSheet ride={ride} canCancelBookings={canCancel} />
```

and each row adds "only confirmed bookings":

```tsx
canCancel={canCancelBookings && booking.status === 'CONFIRMED'}
```

No new date code. The button opens the shared `ConfirmDialog` ("Cancel Asha's booking?"), and the server's own
message appears in it if it refuses.
