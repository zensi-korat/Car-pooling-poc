---
paths:
  - 'src/features/**/api/**/*.ts'
  - 'src/services/api/**/*.ts'
---

# API layer: schemas and request functions

## Files

- `api/<module>Schema.ts`: Zod schemas + types (`z.infer`), form schemas, and request param/body types.
- `api/<module>Api.ts`: the request functions. Nothing else in the app writes an `/api/...` URL.
- Shared plumbing comes only from `@/services/api`: `api()`, `ApiError`, `getErrorMessage`, `pageSchema`, `Page`.

## Zod

- Every API **response** is described with Zod. Types come from `z.infer<typeof xSchema>`; never write the same
  shape twice by hand.
- Pass the schema to `api()`: `api('/api/…', { params, signal, schema: xSchema })`. It checks the response;
  a wrong shape becomes an `ApiError` ('InvalidResponseError') with a friendly message, plus the details in the console.
- Paginated lists: `pageSchema(itemSchema)`, built once at module level. Plain arrays: `z.array(itemSchema)`, also
  at module level.
- Admin variants extend the base: `adminRideSchema = rideSchema.extend({ driver: … })`.
- If two roles need the same schema, it lives in `features/shared/<module>/api/` and both import it from there.
- Enums: `z.enum([...])`. Use `xSchema.options` for dropdown lists and URL readers (no second hand-written list).
- Swagger mapping: `enum` → `z.enum`; `format: date(-time)` → `z.string()`; nullable → `.nullable()`;
  free-form object → `z.record(z.string(), z.unknown())`; fields only described in text → add them after
  checking real data. Always check a **real response**, not Swagger's example.
- Zod drops fields the schema doesn't list, so add a field to the schema before using it.
- Form rules are Zod schemas too, in the same file (e.g. `loginSchema`, `rideFormSchema`).
- Request params and bodies we build ourselves stay plain TS types (nothing to check at runtime).

## Request functions

- One exported function per endpoint. Above it, one comment line: `METHOD /path → what comes back`, then the error
  codes the server can send and what they mean.
- GETs take `signal?: AbortSignal` as the last argument and pass it on (TanStack Query cancels stale requests).
- Return type is written out: `Promise<Ride>`, `Promise<Page<AdminUser>>`.

```ts
const rideBookingsSchema = z.array(rideBookingSchema)

// GET /api/rides/{id}/bookings → every booking on the driver's own ride, cancelled ones included.
export function listRideBookings(id: string, signal?: AbortSignal): Promise<RideBooking[]> {
  return api(`/api/rides/${id}/bookings`, { signal, schema: rideBookingsSchema })
}

// PATCH /api/rides/{id}/cancel → the cancelled ride. 409 already cancelled/completed.
export function cancelRide(id: string): Promise<Ride> {
  return api(`/api/rides/${id}/cancel`, { method: 'PATCH', schema: rideSchema })
}
```

## Known exceptions (don't "fix" these)

- `features/shared/places/api/placesApi.ts` calls LocationIQ with plain `axios`: `api()` would send our cookies to
  a third party.
- `logout()` calls `api()` without a schema: the response has no body.
