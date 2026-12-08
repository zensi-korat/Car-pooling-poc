# Driver: Post a ride (TanStack Form + Zod + PlaceInput)

> **Renamed later (Edit ride step):** the form is now `RideForm.tsx` (it posts **and** edits), the converter is
> `toRideBody`, and the body type is `RideBody`, because `PATCH /api/rides/{id}` takes the same body as `POST`.
> See `LEARN-edit-ride.md`.

A new page, **`/driver/rides/new`**, where a driver posts a ride. It's the first place the `PlaceInput` from
`LEARN-places-locationiq.md` is used, and the first form built with **TanStack Form**.

1. [The big picture](#1-the-big-picture)
2. [What the server wants](#2-what-the-server-wants)
3. [The form's rules: `rideFormSchema`](#3-the-forms-rules-rideformschema)
4. [Form values → request body: `toRideBody`](#4-form-values--request-body-tocreateridebody)
5. [The request and the mutation hook](#5-the-request-and-the-mutation-hook)
6. [TanStack Form, from zero](#6-tanstack-form-from-zero)
7. [The form component: `RideForm.tsx`](#7-the-form-component-postrideformtsx)
8. [The page, the route and the button](#8-the-page-the-route-and-the-button)
9. [Small changes to existing files](#9-small-changes-to-existing-files)
10. [Our old forms vs TanStack Form](#10-our-old-forms-vs-tanstack-form)
11. [The date picker: `DateTimePicker`](#11-the-date-picker-datetimepicker)
12. [What does `noValidate` do?](#12-what-does-novalidate-do)
13. [How bear-portal-new does forms (and why ours look different)](#13-how-bear-portal-new-does-forms)
14. [Try it yourself](#14-try-it-yourself)

---

## 1. The big picture

```
My Rides page ── "Post a ride" button ──► /driver/rides/new  (DriverPostRidePage)
                                              │
                                              │ useMyVehicles() → keep only APPROVED ones
                                              ▼
                                         RideForm  (TanStack Form)
                                              │ From / To (PlaceInput), Departure, Fare, Vehicle
                                              │ press "Post ride"
                                              ▼
                                   rideFormSchema checks the values (Zod)
                                       │ wrong → a red message under each wrong field
                                       │ right ↓
                                   toRideBody(values) → the request body
                                              ▼
                                   useCreateRide → POST /api/rides
                                       │ error → red box with the SERVER's message
                                       │ ok → toast "Ride posted" + back to My Rides (list refreshed)
```

All the files:

```
src/features/driver/rides/
  api/ridesSchema.ts             + rideFormSchema, RideFormValues, RideBody
  api/ridesApi.ts                + createRide()
  hooks/useCreateRide.ts         NEW: the mutation
  lib/rides.ts                   + toRideBody()      (+ 2 tests)
  components/RideForm.tsx    NEW: the form + "no approved vehicle" box
src/components/DateTimePicker.tsx         NEW: shadcn Calendar + time input, for every date-time field
src/components/ui/field.tsx               NEW (shadcn): Field, FieldLabel, FieldError, FieldDescription, FieldGroup
src/components/form.tsx                   + LabeledField: label + hint + first error around any control
src/lib/dates.ts                          + formatDayText() ("2026-11-20" → "20 Nov 2026"), shared with DateRangeFilter
src/layouts/DashboardLayout.tsx           + "Post a Ride" in the driver's sidebar
public/favicon.svg                        the app logo (white car on dark) instead of Vite's default
src/pages/driver/DriverPostRidePage.tsx   NEW: the page
src/pages/driver/DriverRidesPage.tsx      + "Post a ride" button
src/routes/AppRoutes.tsx                  + /driver/rides/new
src/features/shared/places/components/PlaceInput.tsx   + accepts aria-invalid / aria-describedby
package.json                              + @tanstack/react-form
```

---

## 2. What the server wants

From Swagger, `POST /api/rides` needs:

| Field                                  | Where it comes from in our form             |
| -------------------------------------- | ------------------------------------------- |
| `originLabel`, `originLat`, `originLng` | the **From** place (`PlaceInput`)           |
| `destLabel`, `destLat`, `destLng`       | the **To** place (`PlaceInput`)             |
| `departureTime` (must be in the future) | the **Departure** date-time box             |
| `estimatedCost` (text like `"1200.00"`) | the **Total fare** box                      |
| `vehicleId` (an APPROVED vehicle)       | the **Vehicle** dropdown                    |
| `totalSeats`                            | **not sent**: the server takes it from the vehicle |

And what can go wrong (the server's answers):

| Code | Meaning                                                                                 |
| ---- | --------------------------------------------------------------------------------------- |
| 400  | Time in the past, or a fare **outside the allowed range for the route** (the message names the range) |
| 409  | The vehicle isn't approved                                                              |
| 429  | Too many changes in a minute (20 per minute)                                            |

We can't know the allowed fare range ourselves (it depends on the distance), so we let the server check it and
**show its message** in the red box. That's our usual rule: show the server's own words.

---

## 3. The form's rules: `rideFormSchema`

In `api/ridesSchema.ts`. It describes what the form's values must look like before we send anything.

```ts
export const rideFormSchema = z
  .object({
    origin: z.custom<Place | null>((place) => place !== null, 'Choose where the ride starts'),
    destination: z.custom<Place | null>((place) => place !== null, 'Choose where the ride ends'),
    departureTime: z
      .string()
      .min(1, 'Choose when you leave')
      .refine((time) => new Date(time) > new Date(), 'Pick a time in the future'),
    estimatedCost: z
      .string()
      .trim()
      .min(1, 'Enter the total fare')
      .regex(/^\d+(\.\d{1,2})?$/, 'Enter an amount like 1200 or 1200.50'),
    vehicleId: z.string().min(1, 'Choose a vehicle'),
  })
  .refine((ride) => !ride.origin || !ride.destination || ride.origin.id !== ride.destination.id, {
    message: 'Pick a different place than the start',
    path: ['destination'],
  })
export type RideFormValues = z.infer<typeof rideFormSchema>
```

New Zod pieces in this file:

| Piece                         | Plain meaning                                                                                                   |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `z.custom<Place \| null>(fn, msg)` | "A value of this TypeScript type. It's OK only if `fn` says `true`." Here: a place must be picked (not `null`). |
| `.refine(fn, msg)`            | An extra check you write yourself. "The time must be later than now."                                           |
| `.regex(pattern, msg)`        | The text must match a pattern. `^\d+(\.\d{1,2})?$` = digits, optionally a dot and 1–2 more digits ("1200", "1200.5", "1200.50"). |
| `.trim()`                     | Remove spaces at both ends before checking.                                                                     |
| `.refine` on the **whole object** | A check that needs **two** fields at once: From and To must be different places.                            |
| `path: ['destination']`       | Where to show that message: under the **To** field (otherwise it would belong to no field).                    |

`RideFormValues` (the TypeScript type) comes from the schema with `z.infer`, so it's never written twice:

```ts
{ origin: Place | null; destination: Place | null; departureTime: string; estimatedCost: string; vehicleId: string }
```

Why is the fare a `string` and not a `number`? Because an input box always holds **text**. Keeping it as text
while the user types (even "12" or "1200.") avoids surprises. We turn it into the server's format at the end.

`RideBody` (in the same file) is a **plain TypeScript type**, not Zod. We build that object ourselves, so
there's nothing to check at runtime (a project rule).

---

## 4. Form values → request body: `toRideBody`

In `lib/rides.ts`. The form's shape and the server's shape are different, so one function converts:

```ts
export function toRideBody(values: RideFormValues): RideBody {
  const { origin, destination } = values
  if (!origin || !destination) throw new Error('Both places are required')
  return {
    originLabel: origin.label,
    originLat: origin.lat,
    originLng: origin.lng,
    destLabel: destination.label,
    destLat: destination.lat,
    destLng: destination.lng,
    departureTime: new Date(values.departureTime).toISOString(),
    estimatedCost: Number(values.estimatedCost).toFixed(2),
    vehicleId: values.vehicleId,
  }
}
```

- **One place → three fields.** `origin` (a `Place`) becomes `originLabel`, `originLat`, `originLng`.
- **The `if (!origin …) throw` line.** TypeScript only knows `origin` is `Place | null`. The schema already made sure
  it isn't `null`, but TypeScript can't see that. This line proves it to TypeScript (after it, `origin` is a `Place`).
- **The time.** The date-time box gives `"2026-11-20T09:30"`, meaning 9:30 **on the user's own clock** (India).
  `new Date(...)` reads it as local time, and `.toISOString()` writes the exact moment for the server:
  `"2026-11-20T04:00:00.000Z"` (Z = UTC, 5½ hours behind India).
  _Isn't `toISOString()` forbidden in this project?_ Only for a **calendar day** (it can shift the date). Here we
  send an exact **moment**, which is exactly what `toISOString()` is for.
- **The fare.** `Number(" 1200 ")` → `1200`, `.toFixed(2)` → `"1200.00"`, the server's format.

It's a **pure function** (same input → same output, touches nothing else), so it has tests in
`lib/__tests__/rides.test.ts`.

---

## 5. The request and the mutation hook

`api/ridesApi.ts`:

```ts
export function createRide(body: RideBody): Promise<Ride> {
  return api('/api/rides', { method: 'POST', body, schema: rideSchema })
}
```

Our usual `api()`: sends the body as JSON, checks the reply (the new ride) with the existing `rideSchema`.

`hooks/useCreateRide.ts`:

```ts
export function useCreateRide() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createRide,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['driver', 'rides'] }),
  })
}
```

- `useMutation` = TanStack Query's tool for **changing** data (POST/PATCH). It gives us `mutate()`, `isPending`,
  `isError`, `error`.
- `onSettled` = "when it's finished (success or not)". `invalidateQueries(['driver', 'rides'])` marks My Rides as
  out of date, so it reloads, and the new ride appears when we go back.

---

## 6. TanStack Form, from zero

### The problem it solves

A form needs to remember a lot: every field's value, which fields have errors, whether the user already pressed
Submit, whether a field was touched… Our older forms keep all that by hand with `useState`. TanStack Form keeps it
**for us**, and each field only redraws when **its own** value changes.

### The three parts you always write

```tsx
// 1. Create the form: starting values, rules, and what to do on submit.
const form = useForm({
  defaultValues: EMPTY_RIDE,
  validationLogic: revalidateLogic(),
  validators: { onDynamic: rideFormSchema },
  onSubmit: ({ value }) => { /* value = all the fields, already valid */ },
})

// 2. A <form> that hands the submit to TanStack Form.
<form onSubmit={(event) => { event.preventDefault(); void form.handleSubmit() }}>

// 3. One <form.Field> per field (logic) wrapping our <LabeledField> (label + hint + error).
<form.Field name="estimatedCost">
  {(field) => (
    <LabeledField
      name={field.name}
      label="Total fare (₹)"
      description="Split among the confirmed riders."
      errors={field.state.meta.errors}
    >
      <Input
        id={field.name}
        value={field.state.value}
        onChange={(event) => field.handleChange(event.target.value)}
        onBlur={field.handleBlur}
        aria-invalid={!field.state.meta.isValid}
      />
    </LabeledField>
  )}
</form.Field>
```

### Part 1: `useForm({...})`

| Option                                | Plain meaning                                                                                     |
| ------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `defaultValues`                       | What every field holds at the start. Also tells TypeScript the form's shape.                      |
| `validators: { onDynamic: rideFormSchema }` | "Use this Zod schema to check the values." TanStack Form understands Zod directly.          |
| `validationLogic: revalidateLogic()`  | **When** to check: first on **submit**, and after a submit, on **every change**. Exactly how our older forms behave: no red messages while you're still filling in for the first time, then live feedback while you fix them. |
| `onSubmit: ({ value }) => …`          | Runs **only if everything is valid**. `value` = all fields.                                      |

In our `onSubmit`, we convert the values and send them:

```ts
onSubmit: ({ value }) => {
  createRide.mutate(toRideBody(value), {
    onSuccess: () => {
      toast.success('Ride posted')
      navigate('/driver/rides')
    },
  })
},
```

### Part 2: the `<form>` element

```tsx
<form noValidate onSubmit={(event) => { event.preventDefault(); void form.handleSubmit() }}>
```

- `event.preventDefault()`: a browser's normal reaction to a submitted form is to **reload the page**. This stops
  that; React handles everything.
- `form.handleSubmit()`: "TanStack, check everything; if it's all fine, call my `onSubmit`."
- `void`: `handleSubmit()` returns a Promise we don't need to wait for; `void` says "I know, ignore it" (keeps the
  linter happy).
- `noValidate`: turn off the browser's own little pop-up checks; our Zod messages do that job.

### Part 3: `<form.Field name="…">{(field) => …}</form.Field>`

- `name="estimatedCost"` connects this field to that value. Misspell it and **TypeScript complains**, because it
  knows the form's shape from `defaultValues`.
- The child is a **function** that receives `field` and returns what to draw ("render prop"). Everything you need
  is on `field`:

| On `field`                         | Plain meaning                                                            |
| ---------------------------------- | ------------------------------------------------------------------------ |
| `field.state.value`                | The field's current value                                                |
| `field.handleChange(newValue)`     | "The user changed it": stores the value (and re-checks if needed)        |
| `field.handleBlur`                 | "The user left the field": TanStack notes it was visited                 |
| `field.state.meta.errors`          | The list of problems for this field (from Zod)                           |
| `field.state.meta.isValid`         | `false` when the field has at least one problem                          |
| `field.name`                       | The field's name (`"estimatedCost"`); we reuse it as the input's `id`    |

### `LabeledField` and the shadcn `Field` pieces (the looks)

TanStack Form does the **logic**; the **looks** come from shadcn's `field` component (shadcn's official pattern for
TanStack Form, ui.shadcn.com → Forms → TanStack Form). Written out in full, every field would repeat the same
lines:

```tsx
<Field data-invalid={!field.state.meta.isValid}>
  <FieldLabel htmlFor={field.name}>Total fare (₹)</FieldLabel>
  {/* the control */}
  <FieldDescription>Split among the confirmed riders.</FieldDescription>
  <FieldError errors={field.state.meta.errors.slice(0, 1)} />
</Field>
```

So those lines live **once**, in our small wrapper **`LabeledField`** (`src/components/form.tsx`, next to the older
`FormField`), and each field only adds its control:

```tsx
export function LabeledField({ name, label, description, errors, children }: LabeledFieldProps) {
  const shown = errors.filter(Boolean).slice(0, 1)
  return (
    <Field data-invalid={shown.length > 0}>
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      {children}
      {description && <FieldDescription>{description}</FieldDescription>}
      <FieldError errors={shown} />
    </Field>
  )
}
```

- `children` = whatever you put between `<LabeledField>` and `</LabeledField>` (the control).
- `{description && …}` = draw the hint only if one was given.
- `errors.filter(Boolean)` drops empty entries; `.slice(0, 1)` keeps only the first problem.

The control itself still gets two props, because only it knows which element is the real input:
`id={field.name}` (so the label points at it) and `aria-invalid={!field.state.meta.isValid}` (red border +
screen readers).

The shadcn pieces inside `LabeledField`:

| Piece              | Plain meaning                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------ |
| `FieldGroup`       | The column that holds all the fields, with even spacing                                                      |
| `Field`            | One field's box: label, control, hint, error. `data-invalid={true}` turns its label red                     |
| `FieldLabel`       | The label. `htmlFor={field.name}` + the control's `id={field.name}` = clicking the label focuses the control |
| `FieldDescription` | A small grey hint under the control ("Split among the confirmed riders.")                                   |
| `FieldError`       | The red message. It takes the `errors` list directly, and `role="alert"` makes screen readers announce it    |

Why only the first error? `FieldError` shows _every_ message it gets as a list. An empty fare breaks two rules at
once ("Enter the total fare" **and** "Enter an amount like…"), but our project shows only the **first** problem
per field.

**How do Zod errors end up under the right field?** Each Zod problem has a **path**, like `['estimatedCost']` or
`['destination']` (that's why the "different place" rule sets `path: ['destination']`). TanStack Form reads the
path and puts the message on that field.

---

## 7. The form component: `RideForm.tsx`

### The starting values (outside the component)

```ts
const EMPTY_RIDE: RideFormValues = { origin: null, destination: null, departureTime: '', estimatedCost: '', vehicleId: '' }
```

Static values live **outside** the component (project rule), so they aren't re-created on every draw.

### The props

```ts
export function RideForm({ vehicles }: Readonly<{ vehicles: Vehicle[] }>)
```

The form receives the **approved vehicles** from the page. It doesn't load them itself; see section 8 for why.

### The five fields

Each one is `form.Field` + `LabeledField` (section 6). Only the control changes:

| Field     | Control                     | Notes                                                                                     |
| --------- | --------------------------- | ----------------------------------------------------------------------------------------- |
| From / To | `PlaceInput`                | `onChange={field.handleChange}`: `PlaceInput` already gives a `Place` (or `null`), so we pass it straight in. |
| Departure | `DateTimePicker`            | shadcn Calendar + time box (section 11). `disablePastDates` greys out past days.         |
| Fare      | shadcn `Input inputMode="decimal"` | `inputMode` = phones show a number keyboard (with a dot), but the value stays text. |
| Vehicle   | shadcn `Select`             | `onValueChange` instead of `onChange` (a Select gives the value directly). Each option shows make, model, plate and **seats**. |

### The server's error and the busy state

```tsx
{createRide.isError && <FormAlert>{createRide.error.message}</FormAlert>}
```

If the server says no (for example _"fare must be between ₹400 and ₹900 for this route"_), its message appears in
the red box at the top.

```tsx
<Button type="submit" disabled={isSaving}>
  {isSaving && <Loader2 data-icon="inline-start" className="animate-spin" />}
  Post ride
</Button>
```

While the request runs: a spinner, and the button is disabled (no double posting).

### `NoApprovedVehicle`

A friendly `Empty` box: _"No approved vehicle yet"_ with a button to **My Vehicles**. Shown instead of the form
when the driver has nothing approved, because the server would refuse the ride anyway (409).

---

## 8. The page, the route and the button

### `pages/driver/DriverPostRidePage.tsx`

```tsx
const { data, isError, error } = useMyVehicles()
const approved = data?.filter((vehicle) => vehicle.status === 'APPROVED')

let content = <RideForm vehicles={approved ?? []} />
if (isError) content = <FormAlert>{error.message}</FormAlert>
else if (!approved) content = <Skeleton className="h-96 max-w-2xl rounded-xl" />
else if (approved.length === 0) content = <NoApprovedVehicle />
```

- `data?.filter(...)`: `?.` because `data` is `undefined` while loading. Then `approved` is `undefined` too, which
  means "still loading" → skeleton.
- Four possible screens: error, loading, no approved vehicle, or the form.

**Why does the page load the vehicles, not the form?** Our folder rule: a module imports only from **itself** or
from **shared** places. `useMyVehicles` lives in the `driver/vehicles` module; the form lives in `driver/rides`.
**Pages** are allowed to combine pieces from several modules, so the page loads the vehicles and hands them to the
form as a prop. Bonus: the form is easier to understand, as it just receives a list.

### `routes/AppRoutes.tsx`

```tsx
<Route path="/driver/rides/new" element={<DriverPostRidePage />} />
```

Inside the `<RoleRoute role="DRIVER" />` group, so only drivers can open it.

### `pages/driver/DriverRidesPage.tsx`

A **Post a ride** button in the page header:

```tsx
<Button asChild>
  <Link to="/driver/rides/new">…Post a ride</Link>
</Button>
```

`asChild` = "don't draw your own `<button>`; give your look to the child instead". So it **looks** like a button
but **is** a link (correct for navigation: right-click → open in new tab works).

---

## 9. Small changes to existing files

- **`PlaceInput.tsx`** now accepts `aria-invalid` and passes it (with `id`) to the input, using "rest props":
  `{ value, onChange, placeholder, ...inputProps }` collects every other prop into `inputProps`, and
  `{...inputProps}` spreads them onto the input.
- **`DateRangeFilter.tsx`** uses the new shared `formatDayText()` instead of its own formatter.
- **`DashboardLayout.tsx`**: a **Post a Ride** item (`CirclePlus` icon) in the driver's sidebar. The sidebar
  compares paths **exactly** (`pathname === to`), so "My Rides" and "Post a Ride" never light up together.
- **`public/favicon.svg`**: the browser-tab icon is now the app logo, the same lucide `CarFront` on the dark
  primary colour as in the sidebar (it used to be Vite's purple logo).
- **`package.json`**: `@tanstack/react-form`.

---

## 10. Our old forms vs TanStack Form

|                                  | Old way (`VehicleFormDialog`, login…)                       | TanStack Form (`RideForm`)                       |
| -------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------- |
| Looks                            | our `FormField` / `TextField` (`components/form.tsx`)       | our `LabeledField` (built on shadcn `Field` pieces)  |
| Values                           | `useState({...})` + an `update(field, value)` helper        | `useForm({ defaultValues })`                         |
| "Has the user pressed Submit?"   | our own `submitted` state                                   | built in (`revalidateLogic`)                         |
| Errors                           | `fieldErrors(schema, values)` on every draw                 | `validators: { onDynamic: schema }` → `field.state.meta.errors` |
| Field names                      | strings we type ourselves                                   | checked by TypeScript                                |
| Redraws                          | the whole form on every key press                           | only the field that changed                          |

Both use the **same Zod schemas**. The old forms stay as they are; moving one of them (for example the vehicle
form) to TanStack Form later would be a good exercise.

---

## 11. The date picker: `DateTimePicker`

`src/components/DateTimePicker.tsx` (shared, like `DateRangeFilter`, so **every future date-time field** uses it).
It follows shadcn's own "date and time picker" example: a **Calendar in a Popover** for the day, and an
**`Input type="time"`** for the time.

```
[ 📅 20 Nov 2026        ]  [ 09:30 ]
   └ click: a calendar pops up     └ the time box (disabled until a day is picked)
```

### One value, two parts

The form keeps **one** text value, the same format the browser's `datetime-local` input uses:

```ts
'2026-11-20T09:30'
const [date = '', time = ''] = value.split('T')   // → '2026-11-20' and '09:30'
```

`split('T')` cuts the text at the `T`. `[date = '', time = '']` is "array destructuring" with defaults: take the
first piece as `date`, the second as `time`, and use `''` if a piece is missing (an empty form).

Because the format didn't change, `toRideBody` and its tests didn't change either.

### Picking a day

```ts
function pickDate(day: Date | undefined) {
  if (!day) return
  onChange(`${toDateText(day)}T${time || DEFAULT_TIME}`)
  setOpen(false)
}
```

- The Calendar gives a `Date`; `toDateText` (from `@/lib/dates`) turns it into `"2026-11-20"`, using the **local**
  day on purpose (never `toISOString()` for a calendar day).
- `time || DEFAULT_TIME`: if no time was chosen yet, start at 09:00, so the value is always complete.
- `setOpen(false)` closes the popup after a pick.

### The calendar options

| Option                                   | Plain meaning                                                  |
| ---------------------------------------- | -------------------------------------------------------------- |
| `mode="single"`                          | Pick one day (the filter uses `"range"`)                       |
| `selected` / `defaultMonth`              | Highlight the chosen day, and open on its month                |
| `disabled={{ before: today }}`           | Grey out past days (only when `disablePastDates` is set)       |
| `startMonth={today}`                     | Don't let the user page back to past months                    |

`const [today] = useState(() => new Date())` is the same "read the clock once" line you met in `MyBookingsList`.
React components must give the same result every time they draw, and `new Date()` changes every millisecond,
so we read it once and remember it.

### The time box

```tsx
<Input type="time" value={time} onChange={(event) => onChange(`${date}T${event.target.value}`)} disabled={disabled || !date} />
```

The browser's own time box, styled as a shadcn `Input`. It stays **disabled until a day is picked**, because a
time on no day means nothing.

### The day label: `formatDayText`

`"2026-11-20"` → `"20 Nov 2026"`. `DateRangeFilter` already had this formatter; the date picker was the
**second** place to need it, so it moved to `@/lib/dates` (with a test), following the "no helper until a second
place needs it" rule.

---

## 12. What does `noValidate` do?

```tsx
<form noValidate onSubmit={…}>
```

Browsers have their **own** built-in form checking. If an input has `required`, `type="email"`, `min`, `pattern`…,
the browser checks it when you submit and, if something's wrong, shows a small **grey bubble** ("Please fill out
this field") and **refuses to submit**.

`noValidate` says: **"browser, don't do your own checking; let my code do it."**

Why we turn it off:

1. **One set of rules, one look.** Our rules live in the Zod schema, and our messages appear in red under each
   field (`FieldError`). Without `noValidate`, some fields could show the browser's grey bubble and others our red
   text, looking different and saying different things.
2. **The browser would hide our messages.** It checks first and stops the submit, so TanStack Form never runs and
   our messages never appear.
3. **The bubble can't be styled**, differs between Chrome / Safari / Firefox, and disappears after a second.
4. **Our rules go further.** "Pick a time in the future" or "From and To must differ" can't be written as HTML
   attributes anyway.

Don't confuse it with `event.preventDefault()`: that one stops the page from **reloading** on submit.
`noValidate` stops the browser's **checking**. We need both.

(`noValidate` in React = the `novalidate` attribute in HTML; React writes HTML attributes in camelCase.)

---

## 13. How bear-portal-new does forms

You couldn't find `form.Field` in bear-portal-new because **it doesn't use TanStack Form at all**. It uses
**react-hook-form**, another popular form library, with:

- `@hookform/resolvers` → `zodResolver(schema)`: plugs a **Zod** schema into react-hook-form,
- shadcn's **older** form components (`Form`, `FormField`, `FormItem`, `FormLabel`, `FormControl`,
  `FormMessage`), which were built for react-hook-form.

The same field, side by side:

```tsx
// bear-portal-new: react-hook-form + shadcn's older Form components
const form = useForm<InviteFormValues>({ resolver: zodResolver(inviteFormSchema), defaultValues: {…} })

<Form {...form}>
  <form onSubmit={form.handleSubmit(onInvite)}>
    <FormField
      control={form.control}
      name="email"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Email</FormLabel>
          <FormControl>
            <Input {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
```

```tsx
// Pool: TanStack Form + shadcn's newer Field components
const form = useForm({ defaultValues: {…}, validationLogic: revalidateLogic(), validators: { onDynamic: schema }, onSubmit })

<form onSubmit={(event) => { event.preventDefault(); void form.handleSubmit() }}>
  <form.Field name="email">
    {(field) => (
      <LabeledField name={field.name} label="Email" errors={field.state.meta.errors}>
        <Input id={field.name} value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} />
      </LabeledField>
    )}
  </form.Field>
```

| Idea                          | bear-portal-new (react-hook-form)            | Pool (TanStack Form)                              |
| ----------------------------- | -------------------------------------------- | ------------------------------------------------- |
| Create the form               | `useForm({ resolver: zodResolver(schema) })` | `useForm({ validators: { onDynamic: schema } })`  |
| One field                     | `<FormField name render={({ field }) => …}>` | `<form.Field name>{(field) => …}</form.Field>`    |
| Wire the input                | `{...field}` (spreads value, onChange…)      | `value` + `onChange` + `onBlur` written out       |
| Label + error wrapper         | `<FormItem>` + `<FormLabel>` + `<FormMessage />` | `<LabeledField>` (our wrapper)                |
| Submit                        | `form.handleSubmit(onInvite)`                | `form.handleSubmit()` → `onSubmit` in `useForm`   |
| Zod                           | through `zodResolver`                        | directly (TanStack understands Zod as is)         |

**So which is "best practice"?** Both are. The **ideas** are identical: one form object, one wrapper per field
with a render function, Zod for the rules, shadcn for the looks. We follow **shadcn's official TanStack Form
guide** (TanStack Form + the `field` component), because TanStack Form is what you were asked to learn and the
`field` component is what shadcn recommends for new forms. If you ever join bear-portal-new, the
`<FormField render={…}>` pattern there will feel familiar.

A later refinement, once we have several TanStack forms: TanStack's `createFormHook` lets you register whole field
components once (`<form.AppField name="fare">{(field) => <field.TextField label="Fare" />}`), so even the `id`,
`value` and `onChange` lines disappear. `LabeledField` already removes most of the repetition, so not yet.

---

## 14. Try it yourself

1. **Open the page.** Log in as a driver → My Rides → **Post a ride**.
2. **Press "Post ride" with everything empty.** A red message appears under each field. Fill one in: its message
   disappears **while you type** (that's `revalidateLogic`: check on submit, then on every change).
3. **Pick the same place twice.** The message shows under **To**, thanks to `path: ['destination']`.
4. **Try a silly fare** (like `1`). Our form accepts it, but the **server** says no and names the allowed range in
   the red box. Our rules check the format; the server checks the business rules.
5. **Use the date picker.** Past days are greyed out; the time box only wakes up after you pick a day. Pick a
   day without touching the time: it starts at 09:00.
6. **Remove `noValidate` for a minute** and add `required` to the fare `Input`. Submit an empty form: the browser's
   grey bubble appears and our red messages don't. Put it back afterwards.
7. **Post a real ride.** You get a "Ride posted" toast and land on My Rides, with the new ride already there
   (`invalidateQueries`). In DevTools → Network, open the `rides` POST request and look at the **Payload**: it's
   the output of `toRideBody` (lat/lng numbers, `"1200.00"`, an ISO time).
8. **Read the test.** `lib/__tests__/rides.test.ts` → `toRideBody`. Change `'1200.5'` to `'1200.555'` and run
   `npm test`: what happens, and why?
