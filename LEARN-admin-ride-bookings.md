# Admin: who booked each ride

The admin **Rides** table got a **Bookings** column. Each row has a **Riders 2** button (2 = `bookedCount`, sent by
the server). Clicking it opens a side panel with every booking on that ride: the rider's name, email and phone, their
share of the fare, when they booked or cancelled, and a Confirmed / Cancelled badge.

You built the first version yourself. This file explains the final code, and the mistakes worth remembering.

---

## 1. The two endpoints

| Endpoint | What's new | Used for |
| --- | --- | --- |
| `GET /api/admin/rides` | each ride now has `bookedCount` (CONFIRMED bookings, 0 when none) | the number on the button |
| `GET /api/admin/rides/{id}/bookings` | new: every booking on one ride, oldest first, a **plain array** | the panel |

---

## 2. The schema file (`api/ridesSchema.ts`)

```ts
export const adminRideSchema = rideSchema.extend({
  driver: z.object({ id: z.string(), name: z.string(), email: z.string() }),
  bookedCount: z.number(),
})
export type AdminRide = z.infer<typeof adminRideSchema>
```

- **`rideSchema.extend({...})`**: "everything a normal ride has, plus these fields". The 13 ride fields aren't copied.
- **Why `bookedCount` must be listed:** Zod **drops fields the schema doesn't know**. The server sent it all along,
  but without this line it would never reach the table.
- **`z.number()`**: the real response has `"bookedCount": 1` (no quotes), so it's a number.

```ts
export const adminRideBookingSchema = bookingSchema.extend({
  rider: z.object({ id: z.string(), name: z.string(), email: z.string(), phone: z.string() }),
  cancelledAt: z.string().nullable(),
})
export type AdminRideBooking = z.infer<typeof adminRideBookingSchema>
```

- **`bookingSchema`** is the shared base (`id`, `status`, `costShare`, `createdAt`) from `features/shared/bookings`.
  Admin may import it because it's in a **shared** folder (never from `features/driver/…`).
- **`.nullable()`**: a confirmed booking has `"cancelledAt": null`. Without `.nullable()`, Zod would reject it.
- **`rider` has no `?`**: the admin gets the contact for **every** booking, so it's always there. (The driver's
  `riderContact` is `.nullish()`, because the driver doesn't get it for cancelled bookings.)

### Value vs type: the two lines that come in pairs

```ts
export const adminRideBookingSchema = …                              // a VALUE: a Zod object that runs in the browser
export type AdminRideBooking = z.infer<typeof adminRideBookingSchema> // a TYPE: exists only while TypeScript checks
```

| | `adminRideBookingSchema` (value) | `AdminRideBooking` (type) |
| --- | --- | --- |
| What it is | a real object with a `.parse()` method | a description of a shape |
| When it exists | at **runtime**, in the browser | only at **compile time**; erased from the JS |
| What it does | checks the server's data | lets the editor and `tsc` check *our* code |
| Where it goes | `schema: rideBookingsSchema` (passed to `api()`) | after a `:` or inside `<…>`: `Promise<AdminRideBooking[]>`, props |

`z.infer<typeof X>` turns the value into the type, so the two can **never disagree**. Change the schema and the type
follows.

**Your mistake was** `Promise<adminRideBookingSchema[]>`: a value where a type belongs. TypeScript says
*"refers to a value, but is being used as a type"*. Rule of thumb: **lowercase `…Schema` = value, PascalCase = type.**

---

## 3. The request file (`api/ridesApi.ts`)

```ts
const rideBookingsSchema = z.array(adminRideBookingSchema)

// GET /api/admin/rides/{id}/bookings → every booking on the ride, confirmed and cancelled, oldest first
// (a plain array, not paginated). 403 not an admin, 404 no ride with that id.
export function listRideBookings(rideId: string, signal?: AbortSignal): Promise<AdminRideBooking[]> {
  return api(`/api/admin/rides/${rideId}/bookings`, { signal, schema: rideBookingsSchema })
}
```

Line by line:

- **`z.array(adminRideBookingSchema)`**: the server sends `[ {...}, {...} ]`, a **list** of bookings. The schema has
  to say "array of bookings", not "one booking". Passing `adminRideBookingSchema` alone would fail with
  *"expected object, received array"* (the same kind of mistake as the `/api/rides/mine` bug, the other way round).
- **Built once at the top of the file**, not inside the function: the schema never changes, so there's no reason to
  rebuild it on every call. That's also why `import { z } from 'zod'` is needed at the top. Without it: *"Cannot find
  name 'z'"*.
- **`rideId: string`**: which ride. It goes into the URL with a template string `` `…/${rideId}/bookings` ``.
- **`signal?: AbortSignal`**: TanStack Query passes it in. If the admin closes the panel before the answer arrives,
  the request is cancelled. Every GET takes it as its last argument.
- **`Promise<AdminRideBooking[]>`**: the return type, written out. `Promise<…>` = "the answer comes later"; `…[]` =
  "a list of". It must match the schema: `api()` returns whatever the schema produces, so `z.array(...)` →
  `AdminRideBooking[]`. If they don't match, TypeScript tells you.
- **The comment line**: our rule for every request function. Method, path, what comes back, and the error codes. It's
  your documentation when you come back in a month.

---

## 4. Query key and hook

```ts
rideBookings: (rideId: string) => ['admin', 'rides', rideId, 'bookings'],   // constants/queryKeys.ts
```

The key starts like the rides list (`['admin', 'rides', …]`), so refreshing admin rides also refreshes the panels.
It's a **function**, because each ride has its own list: ride A's bookings are cached apart from ride B's.

```ts
export function useAdminRideBookings(rideId: string, enabled: boolean) {
  return useQuery({
    queryKey: QUERY_KEYS.admin.rideBookings(rideId),
    queryFn: ({ signal }) => listRideBookings(rideId, signal),
    enabled,
  })
}
```

**`enabled`** = only fetch while the panel is open. The table has up to 50 rows, each with a button. Without it,
opening the page would send 50 booking requests nobody asked for.

---

## 5. The panel (`components/RideBookingsSheet.tsx`)

Started as a copy of the driver's `RideBookingsSheet` (a copy, not an import: roles never import from each other),
then changed for the admin:

| Driver's panel | Admin's panel | Why |
| --- | --- | --- |
| `ride: Ride` | `ride: AdminRide` | the admin table's rides carry `bookedCount` and `driver` |
| count = `totalSeats - seatsAvailable` | `ride.bookedCount` | the server sends it; no maths needed |
| `canCancelBookings` + cancel button | removed | there's no admin endpoint to cancel a booking |
| `booking.riderContact?.phone` (may be missing) | `booking.rider.phone` (always there) | the schema says `rider` is required |
| name + phone | name + **email** + phone | the admin endpoint sends the email; that's its point |

Kept from the driver's version: confirmed bookings first (`toSorted`), the skeleton while loading, the `Empty` state,
and the fare + `BookingStatusBadge` on the right.

**TypeScript as a to-do list:** the unused `canCancel` and leftover imports were all flagged by `tsc` and oxlint.
When you copy a component, run `npm run check` and clean up whatever it reports.

---

## 6. The table (`components/RidesTable.tsx`)

A `'Bookings'` heading in `HEADINGS`, and one cell per row: `<RideBookingsSheet ride={ride} />`. Each row's button
owns its own `open` state, so every panel is independent.

---

## 7. Tests (`__tests__/ridesSchema.test.ts`)

- A **real** ride from the API → `bookedCount` and `driver` survive, and `"vehicle": null` is accepted (old rides
  have no vehicle snapshot).
- A ride without `bookedCount` → fails (we'd see it in the console if the server stopped sending it).
- A cancelled booking keeps the rider's contact; a confirmed one may have `cancelledAt: null`.

The booking test data follows Swagger. When you open a ride with bookings, compare the Network response with it.

---

## 8. Try it

1. Log in as an **admin** → **Rides**. A new **Bookings** column shows **Riders 2**, **Riders 0**…
2. Click one: the panel slides in. Network shows **one** `…/bookings` request, only now (that's `enabled`).
3. Close it and open it again: no new request if it's still fresh (TanStack Query's cache, keyed by ride id).
4. Open a ride with 0 bookings: "No bookings".
