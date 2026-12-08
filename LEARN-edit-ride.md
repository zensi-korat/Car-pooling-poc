# Driver: Edit ride (one form, two jobs)

A driver can change a ride's **route, time, fare or vehicle** at **`/driver/rides/:id/edit`**, using
`PATCH /api/rides/{id}`. Almost everything is reused from Post a ride (`LEARN-post-a-ride-tanstack-form.md`), so
this file is mostly about **reuse**: how one form does two jobs.

1. [The server's rules](#1-the-servers-rules)
2. [All the files](#2-all-the-files)
3. [When the Edit button shows: `getRideActions`](#3-when-the-edit-button-shows-getrideactions)
4. [Ride → form values: `toRideFormValues`](#4-ride--form-values-toridefromvalues)
5. [Time back and forth: `toDateTimeText`](#5-time-back-and-forth-todatetimetext)
6. [One form, two jobs: `RideForm`](#6-one-form-two-jobs-rideform)
7. [The edit page and `:id` in the URL](#7-the-edit-page-and-id-in-the-url)
8. [The request and the hook](#8-the-request-and-the-hook)
9. [Try it yourself](#9-try-it-yourself)

---

## 1. The server's rules

From Swagger, `PATCH /api/rides/{id}`:

- Takes **the same body as `POST /api/rides`** (all the fields, not only the changed ones).
- **409** if the ride is no longer `SCHEDULED`, or **has a confirmed booking**. A rider who already has a seat
  shouldn't have the route or time change under them; the driver must cancel and post again instead.
- The seats are reset to the (new) vehicle's capacity, so switching vehicle switches the seat count.
- Otherwise the same errors as posting (time in the past, fare outside the route's range…).

---

## 2. All the files

```
src/lib/dates.ts                          + toDateTimeText(): a moment → "2026-11-20T09:30" (+ tests)
src/features/driver/rides/
  api/ridesSchema.ts                      CreateRideBody → RideBody (shared by POST and PATCH);
                                          the "different places" rule compares coordinates
  api/ridesApi.ts                         + updateRide(id, body)
  hooks/useUpdateRide.ts                  NEW: the mutation
  lib/rides.ts                            getRideActions + canEdit; + toRideFormValues(); toCreateRideBody → toRideBody
  components/RideForm.tsx                 was PostRideForm.tsx: now posts AND edits; + RideNotFound
  components/MyRidesList.tsx              + "Edit" button on ride cards
src/pages/driver/DriverEditRidePage.tsx   NEW: the page
src/pages/driver/DriverPostRidePage.tsx   uses RideForm
src/routes/AppRoutes.tsx                  + /driver/rides/:id/edit
```

**Renaming a file:** `PostRideForm.tsx` became `RideForm.tsx` with a plain `mv`. Git notices the rename when you
stage it (`git add -A` shows it as `renamed:`).

---

## 3. When the Edit button shows: `getRideActions`

```ts
export function getRideActions(ride: Ride, now: Date): RideActions {
  if (ride.status !== 'SCHEDULED') return { canEdit: false, canCancel: false, canComplete: false }
  const departed = now >= new Date(ride.departureTime)
  return {
    canEdit: !departed && ride.seatsAvailable === ride.totalSeats,
    canCancel: isBeforeDepartureDay(ride.departureTime, now),
    canComplete: departed,
  }
}
```

- `seatsAvailable === totalSeats` = "every seat is still free" = **nobody has booked**. That's the server's 409
  rule, checked before showing the button, so drivers don't see a button that can't work.
- `!departed`: the server only accepts a departure time in the future anyway.
- `departed` is computed once and used twice (edit and complete), which reads better than writing the comparison
  twice.

On the card (`MyRidesList.tsx`):

```tsx
{canEdit && (
  <Button variant="outline" size="sm" asChild>
    <Link to={`/driver/rides/${ride.id}/edit`}>
      <Pencil data-icon="inline-start" />
      Edit
    </Link>
  </Button>
)}
```

`{canEdit && (…)}` = draw it only when `canEdit` is true. `` `/driver/rides/${ride.id}/edit` `` is a **template
string**: backticks let you put a value inside text with `${…}`.

---

## 4. Ride → form values: `toRideFormValues`

Post a ride goes **form → body** (`toRideBody`). Editing first needs the opposite: **ride → form**.

```ts
export function toRideFormValues(ride: Ride, vehicles: Vehicle[]): RideFormValues {
  return {
    origin: { id: `${ride.id}-origin`, label: ride.originLabel, address: '', lat: ride.originLat, lng: ride.originLng },
    destination: { id: `${ride.id}-dest`, label: ride.destLabel, address: '', lat: ride.destLat, lng: ride.destLng },
    departureTime: toDateTimeText(new Date(ride.departureTime)),
    estimatedCost: ride.estimatedCost,
    vehicleId: vehicles.find((vehicle) => vehicle.plateNumber === ride.vehicle?.plate)?.id ?? '',
  }
}
```

- **The places.** `PlaceInput` works with `Place` objects (`{ id, label, address, lat, lng }`), so we build two from
  the ride's fields. They didn't come from LocationIQ, so they get made-up ids and an empty address. If the driver
  doesn't touch the route, the same label and coordinates go back to the server unchanged.
- **The time.** The server's ISO time becomes the picker's local text (next section).
- **The fare.** `"1200.00"` already matches the form's rule (`1200` or `1200.50`), so it's used as is.
- **The vehicle: a real-data surprise.** A ride doesn't carry its `vehicleId`, only a **snapshot**
  (`make, model, colour, plate`). We checked Swagger to be sure. So we find the vehicle whose `plateNumber` equals
  the snapshot's `plate` (plates are unique).
  - `ride.vehicle?.plate`: `?.` because `vehicle` can be missing.
  - `.find(…)?.id`: `find` gives `undefined` when nothing matches, and `?.id` doesn't crash on that.
  - `?? ''`: no match (for example the vehicle is no longer approved) → empty, and the driver picks one.

**Why the "different places" rule changed.** It used to compare LocationIQ ids. A ride loaded for editing has
made-up ids, so comparing ids would miss a "same place twice". **Coordinates** are what every place has, wherever
it came from:

```ts
.refine(({ origin, destination }) => !origin || !destination || origin.lat !== destination.lat || origin.lng !== destination.lng, …)
```

`({ origin, destination })` = "destructuring": take those two fields straight out of the object.

---

## 5. Time back and forth: `toDateTimeText`

```ts
export function toDateTimeText(date: Date): string {
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${toDateText(date)}T${hours}:${minutes}`
}
```

The round trip:

```
server:  "2026-11-20T04:00:00.000Z"        (UTC)
   │ new Date(…) + toDateTimeText          ← toRideFormValues
form:    "2026-11-20T09:30"                (your clock, India)
   │ new Date(…).toISOString()             ← toRideBody
server:  "2026-11-20T04:00:00.000Z"        same moment, nothing lost
```

- `getHours()` / `getMinutes()` read the **browser's local clock**, like `toDateText` does for the day.
- `padStart(2, '0')`: `9` → `"09"`, so the text is always `HH:MM`.

A test checks the round trip: `toRideBody(toRideFormValues(ride))` gives back the ride's original time.

---

## 6. One form, two jobs: `RideForm`

```tsx
type RideFormProps = Readonly<{ vehicles: Vehicle[]; ride?: Ride }>

export function RideForm({ vehicles, ride }: RideFormProps) {
  const createRide = useCreateRide()
  const updateRide = useUpdateRide()
  const save = ride ? updateRide : createRide
```

**No `ride` → post. A `ride` → edit.** The same idea your `VehicleFormDialog` uses (`vehicle ? update : create`).

What changes depending on `ride`:

| Part              | Post (no ride)       | Edit (a ride)                          |
| ----------------- | -------------------- | -------------------------------------- |
| Starting values   | `EMPTY_RIDE`         | `toRideFormValues(ride, vehicles)`     |
| Request           | `createRide.mutate(body)` | `updateRide.mutate({ id: ride.id, body })` |
| Toast             | "Ride posted"        | "Ride updated"                         |
| Button            | "Post ride"          | "Save changes"                         |

Everything else (the five fields, the rules, `LabeledField`, the error box, the spinner) is shared.

```ts
onSubmit: ({ value }) => {
  const body = toRideBody(value)
  if (ride) updateRide.mutate({ id: ride.id, body }, { onSuccess: () => done('Ride updated') })
  else createRide.mutate(body, { onSuccess: () => done('Ride posted') })
},
```

- Both requests send the **same body** (the server's rule), built by the same `toRideBody`.
- `done(message)` shows the toast and goes back to My Rides; written once, used by both.
- `save` = whichever mutation this form uses, so `save.isPending` and `save.error` work for both.

**`defaultValues` are read once**, when the form first appears. That's why the edit page waits until the ride
and the vehicles have loaded before drawing `RideForm` (next section). Otherwise the form would start empty and
not refill itself.

---

## 7. The edit page and `:id` in the URL

```tsx
<Route path="/driver/rides/:id/edit" element={<DriverEditRidePage />} />
```

`:id` is a **URL parameter**, a placeholder. `/driver/rides/abc-123/edit` matches it with `id = "abc-123"`.
The page reads it with React Router's `useParams()`:

```tsx
const { id } = useParams()
const rides = useMyRides()
const vehicles = useMyVehicles()

const ride = rides.data?.find((r) => r.id === id)
const approved = vehicles.data?.filter((vehicle) => vehicle.status === 'APPROVED')
const error = rides.error ?? vehicles.error
```

- **No "get one ride" endpoint for drivers**, so we look the ride up in **My Rides**. Coming from the My Rides
  page, that list is already in TanStack Query's cache, so the form appears instantly.
- Two queries, so two possible errors: `rides.error ?? vehicles.error` = "the first one that exists".

Four possible screens, checked in order:

```tsx
let content: ReactNode
if (error) content = <FormAlert>{error.message}</FormAlert>
else if (!rides.data || !approved) content = <Skeleton … />   // still loading
else if (!ride) content = <RideNotFound />                    // wrong id in the URL
else content = <RideForm ride={ride} vehicles={approved} />
```

`ReactNode` = "anything React can draw". Declaring `content` with that type lets each branch put a different
component in it.

`RideNotFound` (in `RideForm.tsx`, next to `NoApprovedVehicle`) is an `Empty` box with a link back to My Rides.

---

## 8. The request and the hook

```ts
// ridesApi.ts
export function updateRide(id: string, body: RideBody): Promise<Ride> {
  return api(`/api/rides/${id}`, { method: 'PATCH', body, schema: rideSchema })
}
```

```ts
// useUpdateRide.ts
mutationFn: ({ id, body }: { id: string; body: RideBody }) => updateRide(id, body),
onSettled: () => queryClient.invalidateQueries({ queryKey: ['driver', 'rides'] }),
```

A mutation receives **one** value, so the hook packs `id` and `body` into one object and unpacks them for
`updateRide` (the same as `useUpdateVehicle`). Afterwards My Rides reloads and shows the new details.

---

## 9. Try it yourself

1. On **My Rides**, an **Edit** button appears only on upcoming rides with **0 booked seats**. Find a ride with a
   booking: no Edit button. Why? (Section 3.)
2. Open Edit: the form is already filled. Change only the fare and save. In DevTools → Network, open the `PATCH`
   request → **Payload**: the route and time were sent back unchanged (the server wants the full body).
3. Pick the **same place** for From and To: the message appears under **To**, even though one of them came from
   the ride, not from LocationIQ (coordinates, section 4).
4. Type a **wrong id** in the address bar: `/driver/rides/nope/edit` shows "Ride not found".
5. Open `lib/__tests__/rides.test.ts` and find the **round trip** test (`turns back into the same body it came
   from`). Why is it useful to test "there and back" instead of each direction alone?
