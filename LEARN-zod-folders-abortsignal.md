# Three questions: where helpers live, how Zod works, and when to use AbortSignal

1. [Where should helper functions live?](#1-where-should-helper-functions-live)
2. [How Zod works, and how to read its syntax](#2-how-zod-works-and-how-to-read-its-syntax)
3. [AbortSignal: where do we really need it?](#3-abortsignal-where-do-we-really-need-it)

---

## 1. Where should helper functions live?

### What bear-portal-new does

I checked the reference repo. It keeps a `lib/` folder **inside each feature** too, and its rule file
(`.claude/rules/utils.md`) says so in plain words:

> - **App-wide utilities** (used by more than one feature) → `src/app/lib/`
> - **Feature-specific utilities** (only make sense for one feature's domain) → `src/app/features/<feature>/lib/`

Real examples from that repo:

```
src/app/features/calendar/lib/
  __tests__/
  calendarEventPriority.ts
  eventFormDateTime.ts
src/app/features/inventory/lib/
  __tests__/
  format-lease-date.ts
  unit-status-display.ts

src/app/lib/                       ← app-wide, split into subfolders
  core/        logger.ts, queryClient.ts, pagination.ts…
  format/      currency.ts, date.ts, name.ts…
  validation/  email.ts, phone.ts…
```

That's the same rule we already follow:

```
src/lib/                               used by many features   → formatFare, initials, readDateRange…
src/features/driver/rides/lib/         used only by driver rides → getRideActions, ridesForTab
```

### Why "close to the feature" is the usual best practice

- **You find things where you use them.** `getRideActions` only makes sense for a driver's rides. Inside
  `driver/rides/` you see it next to the components that call it.
- **Deleting a feature is clean.** Remove `features/driver/rides/` and nothing is left behind in a shared folder.
- **The shared `src/lib/` stays small and truly shared.** If every feature dumped its helpers there, it would
  become a junk drawer where nobody knows what's safe to change.
- **It keeps the role rules simple.** A driver helper in `src/lib/` could be imported by admin code by
  mistake. Inside `driver/` it's clearly "driver only".

### The other options (and why they're weaker here)

| Option | Example | Problem |
|---|---|---|
| Everything in `src/lib/` | `src/lib/rides.ts` | Mixes shared and one-feature code; `lib/` grows into a junk drawer |
| Next to the component | `components/rideRules.ts` | `components/` is for UI; pure logic + tests get lost among `.tsx` files |
| Inside the component file | `function getRideActions` in `MyRidesList.tsx` | Can't be tested on its own; the component file gets long |
| A `utils/` folder instead of `lib/` | `features/driver/rides/utils/` | Same idea, different name. Only worth it if you prefer the word |

### My recommendation

Keep it as it is: it matches bear-portal-new and our CLAUDE.md. One idea we *could* copy later from
bear-portal-new is splitting the top-level `src/lib/` into `core/`, `format/` and `validation/`. That only
helps once it holds many files; today it has about 8, so it isn't needed yet.

If you still prefer a different layout (for example, renaming feature `lib/` to `utils/`), tell me which one
and I'll move the files and update CLAUDE.md so the rule stays written down.

---

## 2. How Zod works, and how to read its syntax

### The problem Zod solves

TypeScript types **disappear** when the code runs. They only exist while you write code.

```ts
type Ride = { id: string; totalSeats: number }
const ride: Ride = await fetchSomething()   // TypeScript *trusts* this. Nothing checks it at runtime.
```

If the server sends `totalSeats: "4"` (text) or forgets the field, TypeScript can't know. The bug shows up
somewhere far away, like `NaN seats` on screen.

**Zod is a checker that runs in the browser.** You describe the shape once, and Zod:

1. **checks** real data against it at runtime, and
2. **gives you the TypeScript type** from the same description (`z.infer`).

One description, two jobs. That's why CLAUDE.md says "never write the same shape twice".

### The basic building blocks

```ts
import { z } from 'zod'

z.string()                     // "hello"
z.number()                     // 42, 3.5
z.boolean()                    // true / false
z.enum(['A', 'B'])             // exactly 'A' or 'B'
z.array(z.string())            // ["a", "b"]
z.object({ name: z.string() }) // { name: "Asha" }
```

They **nest** like LEGO. A schema is just a value you store in a `const`:

```ts
// src/features/shared/rides/api/rideSchema.ts
export const rideStatusSchema = z.enum(['SCHEDULED', 'COMPLETED', 'CANCELLED'])

export const rideVehicleSchema = z.object({
  make: z.string(),
  model: z.string(),
  colour: z.string(),
  plate: z.string(),
})

export const rideSchema = z.object({
  id: z.string(),
  totalSeats: z.number(),
  status: rideStatusSchema,                 // a schema used inside another schema
  vehicle: rideVehicleSchema.nullish(),     // an object, null, or missing
  // …
})
```

Read `rideSchema` aloud: *"an object with `id` (text), `totalSeats` (number), `status` (one of three
words), and `vehicle` (a vehicle object, null, or missing)."*

### Modifiers: the dot methods

You add rules by chaining methods with dots. Each one returns a **new** schema:

| Syntax | Means | Accepts |
|---|---|---|
| `z.string().nullable()` | always present, may be `null` | `"x"`, `null` |
| `z.string().optional()` | may be missing (`undefined`) | `"x"`, missing |
| `z.string().nullish()` | `null` **or** missing | `"x"`, `null`, missing |
| `z.string().min(1, 'Required')` | at least 1 character, else this message | `"x"` |
| `z.string().trim()` | removes spaces at both ends **before** checking | `"  x "` → `"x"` |
| `z.string().regex(/^[6-9]\d{9}$/, 'msg')` | must match a pattern | `"9876543210"` |
| `xSchema.extend({ more: z.string() })` | same object + extra fields | |

Real example, the email rule in `auth/api/authSchema.ts`:

```ts
const emailSchema = z
  .string()                                 // 1. must be text
  .min(1, 'Email is required')              // 2. not empty (else this message)
  .regex(EMAIL_PATTERN, 'Enter a valid email, like name@example.com')   // 3. looks like an email
```

Rules run top to bottom. The text in quotes is the message the form shows when that rule fails.

### Getting the TypeScript type: `z.infer`

```ts
export type Ride = z.infer<typeof rideSchema>
```

Read it from the inside out:

- `rideSchema` is a **value** (an object living in memory).
- `typeof rideSchema` = "the TypeScript type of that value" (the schema's own type).
- `z.infer<…>` = "the type of the data this schema accepts".

Result, as if you'd written it by hand:

```ts
type Ride = {
  id: string
  totalSeats: number
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED'
  vehicle?: { make: string; model: string; colour: string; plate: string } | null
}
```

Change the schema → the type changes with it. They can never disagree.

### Checking data: `parse` vs `safeParse`

```ts
rideSchema.parse(data)       // returns the data, or THROWS an error
rideSchema.safeParse(data)   // never throws; returns a result object you inspect
```

`safeParse` gives back one of two shapes:

```ts
{ success: true,  data: { ...the checked data } }
{ success: false, error: ZodError }   // error.issues = a list of what went wrong, with the path
```

We use `safeParse` in both places Zod runs, so *we* decide what happens on failure.

### Where Zod runs in our app

**① Every API response**: `src/services/api/axiosClient.ts`

```ts
api('/api/rides/mine', { signal, schema: ridesSchema })
```

```ts
function parseResponse<T>(schema: z.ZodType<T>, data: unknown, status: number, path: string): T {
  const result = schema.safeParse(data)
  if (result.success) return result.data
  console.error(`Unexpected response from ${path}:\n${z.prettifyError(result.error)}`)
  throw new ApiError(status, 'InvalidResponseError', INVALID_RESPONSE_MESSAGE)
}
```

- `data: unknown`: before checking, we honestly don't know what it is.
- Success → typed, checked data goes back to the hook and the screen.
- Failure → the console shows exactly which field was wrong (for you), and the screen shows one friendly
  sentence (for the user).

Example: if the server sent `"totalSeats": "4"`, the console would say something like:

```
Unexpected response from /api/rides/mine:
✖ Invalid input: expected number, received string
  → at [0].totalSeats
```

`[0].totalSeats` = "the first item in the array, field totalSeats".

**② Form validation**: `src/lib/validation.ts`

```ts
const result = schema.safeParse(values)
for (const issue of result.error.issues) {
  const field = issue.path[0]            // e.g. 'email'
  errors[field] ??= issue.message        // keep only the FIRST message per field
}
```

The same schema rules become the red messages under each input.

### Four Zod behaviours worth knowing

1. **Extra fields are dropped.** If the server sends `driverPhone` and the schema doesn't list it,
   `result.data` won't have it. That's why CLAUDE.md says *"add a field to the schema before using it"*.
2. **Missing fields fail**, unless you mark them `.optional()` / `.nullish()`.
3. **`.options` gives the list back.** `rideStatusSchema.options` → `['SCHEDULED', 'COMPLETED', 'CANCELLED']`.
   We use it for dropdowns and URL readers, so the list is never typed twice.
4. **Build schemas once, at module level** (outside functions), e.g. `const ridesSchema = z.array(rideSchema)`
   at the top of `ridesApi.ts`. Building one is work; checking with it is cheap.

### A schema-making function: `pageSchema`

```ts
// src/services/api/page.ts
export function pageSchema<T extends z.ZodType>(itemSchema: T) {
  return z.object({
    items: z.array(itemSchema),
    total: z.number(),
    page: z.number(),
    pageSize: z.number(),
  })
}

const ridesPageSchema = pageSchema(adminRideSchema)   // { items: AdminRide[], total, page, pageSize }
```

Every paginated endpoint has the same wrapper, so a function builds it around any item schema.
`<T extends z.ZodType>` means "T can be any Zod schema". It's a **generic**: a type passed in like an argument.

### What does NOT get a Zod schema

Data **we** build ourselves (request params, request bodies) stays a plain TypeScript type, e.g.
`ListRidesParams`. TypeScript already checks our own code while we write it. Zod is for data from
**outside**: the server, or what the user types.

### Try it yourself

Paste this in any test file, run `npx vitest run <file>`, and play with it:

```ts
import { z } from 'zod'
import { it } from 'vitest'

const seatSchema = z.object({ seats: z.number().min(1), note: z.string().nullish() })

it('play', () => {
  console.log(seatSchema.safeParse({ seats: 2 }))                 // success, note missing is fine
  console.log(seatSchema.safeParse({ seats: 0 }))                 // fails: too small
  console.log(seatSchema.safeParse({ seats: '2' }))               // fails: string, not number
  console.log(seatSchema.safeParse({ seats: 2, extra: true }))    // success, `extra` is dropped
})
```

---

## 3. AbortSignal: where do we really need it?

### What it is

An `AbortSignal` is a "stop" button for a request that's still on its way. The request is cancelled in the
browser, and its answer is thrown away.

```ts
const controller = new AbortController()
api('/api/auth/me', { signal: controller.signal })
controller.abort()     // stop it
```

With TanStack Query you don't create the controller yourself. Query hands you one:

```ts
queryFn: ({ signal }) => listRides(params, signal)
```

### What TanStack Query does with it

This is the key fact (from the TanStack Query docs, "Query Cancellation"):

- **If you don't use `signal`:** when the screen stops needing a query, the request **keeps going** and its
  answer is **saved in the cache**. Nothing is cancelled.
- **If you do use `signal`:** when the query is no longer needed before it finishes, TanStack **aborts** the
  request, and nothing is saved.

"No longer needed" happens in two ways:

1. **The query key changed**: new page, new filter, new search text. The old request is now out of date.
2. **The component unmounted**: the user left the page.

So the question for each query is: *will the old request often become useless while it's still running?*

### Where it really helps: lists whose parameters change

```ts
// useAdminUsers: the key changes with every page click, filter or search
queryKey: ['admin', 'users', params],
queryFn: ({ signal }) => listUsers(params, signal),
```

You click Next → Next → Next quickly: without a signal, 3 requests run to the end and the server does all
the work. With it, the out-of-date ones are stopped. **Keep it** in all 4 admin lists: users, rides,
audit-logs, vehicles.

### Where it's needed for correctness: our own `useEffect`

```ts
// src/features/auth/AuthProvider.tsx
useEffect(() => {
  const controller = new AbortController()
  getMe(controller.signal)
    .then(...)
    .catch(() => {
      if (controller.signal.aborted) return   // we cancelled it ourselves: not a real failure
      ...
    })
  return () => controller.abort()             // cleanup
}, [])
```

This one doesn't use TanStack Query, so nobody else tidies up. In development, React runs effects **twice**
(StrictMode) to catch bugs. Without the abort, the first run's answer could arrive late and overwrite
the state. **Keep it.**

### Where it adds nothing: fixed-key queries

```ts
useMyVehicles     queryKey: ['driver', 'vehicles']              ← key never changes
useMyRides        queryKey: ['driver', 'rides']                 ← key never changes
useRideBookings   queryKey: ['driver', 'rides', id, 'bookings'] ← one per ride, stays mounted with the card
```

There's no "out-of-date" request here. The signal can only fire when the user leaves the page mid-request,
and then it's slightly *worse*: the answer is thrown away. Without a signal it would land in the cache,
and coming back to the page would show it instantly. So in these three, `signal` is **not necessary**.
It isn't wrong; it just doesn't earn its place.

### Where to never use it: writes (mutations)

```ts
useMutation({ mutationFn: cancelRide })   // no signal: TanStack doesn't even offer one here
```

Aborting a `PATCH` or `POST` in the browser **doesn't undo it on the server**. The ride may already be
cancelled; you'd just lose the answer telling you so. Writes always run to the end.

### Summary

| Where | Use a signal? | Why |
|---|---|---|
| Lists with page / filter / search in the key (4 admin lists) | ✅ Yes | Stops out-of-date requests |
| Our own `useEffect` fetch (`AuthProvider`) | ✅ Yes | Cleanup; ignore the cancelled first run |
| Fixed-key queries (`useMyVehicles`, `useMyRides`, `useRideBookings`) | ➖ Not needed | Nothing becomes out of date; better to let the answer reach the cache |
| Mutations (create, update, cancel, upload) | ❌ Never | The server may already have done it |

The plumbing stays either way: `api()` accepts an optional `signal`, so any request *can* be cancelled
when it's worth it.

The three "not needed" queries still use it today (I followed the admin pattern). If you want, I'll remove
it from them so the code matches this table.
