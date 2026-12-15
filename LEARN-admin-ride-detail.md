# Admin: one ride in full (`GET /api/admin/rides/{id}`)

The **Riders** button on the admin Rides table now opens **Ride details**: the driver's phone, the stopovers,
how many seats are booked on each stretch of the route, and every booking. Before, the panel called
`GET /api/admin/rides/{id}/bookings` (bookings only). One request now brings everything, so that call is gone.

The old panel is explained in [LEARN-admin-ride-bookings.md](LEARN-admin-ride-bookings.md); this file only covers
what changed.

---

## 1. The endpoint

`GET /api/admin/rides/{id}` returns the ride's normal fields **plus**:

| Field | What it is | Used? |
| --- | --- | --- |
| `driver` | `{ id, name, email, phone }` | ✅ the phone under the driver's name |
| `bookedSeats` | seats held by CONFIRMED bookings | in the schema |
| `legs` | one entry per leg (stop → next stop): `seatsBooked`, `seatsFree` | ✅ "Seats per stretch" + the "via" line |
| `bookings` | every booking, confirmed and cancelled, with the rider's contact | ✅ the booking cards |
| `stops`, `prices`, `auditLog` | the route points, every price, the history | ❌ not yet |

Errors: 400 the id isn't a UUID, 403 not an admin, 404 no such ride.

**Why leave fields out?** Zod keeps only the fields the schema lists and silently drops the rest. So a schema
only needs what the screen uses. Adding `auditLog` later is just one more line in the schema.

---

## 2. The files, in the order they were written

| # | File | What changed |
| --- | --- | --- |
| 1 | `admin/rides/api/ridesSchema.ts` | `rideLegSchema` + `adminRideDetailSchema` (extends `rideSchema`, reuses `adminRideBookingSchema`) |
| 2 | `admin/rides/api/ridesApi.ts` | `getRide(rideId, signal)` added, `listRideBookings` removed |
| 3 | `constants/queryKeys.ts` | `admin.ride(rideId)` → `['admin', 'rides', rideId]` replaces `admin.rideBookings` |
| 4 | `admin/rides/hooks/useAdminRide.ts` | was `useAdminRideBookings.ts`: same idea, calls `getRide` |
| 5 | `admin/rides/components/RideDetailSheet.tsx` | was `RideBookingsSheet.tsx`: the panel |
| 6 | `admin/rides/__tests__/ridesSchema.test.ts` | 3 tests for `adminRideDetailSchema` |

### Reuse instead of copy (step 1)

```ts
export const adminRideDetailSchema = rideSchema.extend({
  driver: z.object({ id: z.string(), name: z.string(), email: z.string(), phone: z.string() }),
  bookedSeats: z.number(),
  legs: z.array(rideLegSchema),
  bookings: z.array(adminRideBookingSchema),
})
```

`rideSchema.extend({...})` = "every field of a ride, plus these". The booking shape already existed, so
`z.array(adminRideBookingSchema)` reuses it. The detail's bookings also carry `fromPosition`/`toPosition`, which
Zod drops because we don't use them.

### Why `enabled: open` (step 4)

The table has up to 50 rows. Without `enabled`, every row's button would fetch its ride's details on page load:
50 requests nobody asked for. With `enabled: open`, a ride is fetched only when its panel opens. Open the same
panel again and the cached answer shows instantly (and is refreshed in the background).

### Two speeds in one panel (step 5)

- **The header** (route, departure, driver's name, seats booked) is built from the **table row** we already have,
  so it appears the moment the panel opens.
- **The body** waits for the detail: skeletons while loading, the server's message in `FormAlert` on error.
- When the detail arrives, the header gets a little richer: `via Vadodara` under the route (the start of every
  leg except the first) and the driver's phone.

"Seats per stretch" is shown only when the ride has stopovers. With one leg it would just repeat the header.

---

## 3. Check it against the real server

The schema was built from Swagger. Open the admin Rides page, open a ride's panel, and in DevTools → Network
click the `rides/<id>` request. Compare its **Response** with the schema. If the panel shows "The server sent data in an
unexpected format", the browser **Console** lists which field didn't match.
