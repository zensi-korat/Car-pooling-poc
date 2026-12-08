# Rider: Find a ride and book a seat (search, `skipToken`, AbortSignal)

A new page, **`/rider/search`** (sidebar: **Find a Ride**). The rider chooses **From**, **To** and, optionally,
**which days**, and sees the matching rides, nearest first. It calls `GET /api/rides/search`.

A topic from your learning list shows up here for real: **AbortSignal**.

1. [What the server offers](#1-what-the-server-offers)
2. [All the files](#2-all-the-files)
3. [The form's rules and the params type](#3-the-forms-rules-and-the-params-type)
4. [Form values → search params: `toSearchParams`](#4-form-values--search-params-tosearchparams)
5. [The hook: `skipToken` and AbortSignal](#5-the-hook-skiptoken-and-abortsignal)
6. [Why we didn't use lodash](#6-why-we-didnt-use-lodash)
7. [The form, the results and the page](#7-the-form-the-results-and-the-page)
8. [Book a seat](#8-book-a-seat)
9. [Try it yourself](#9-try-it-yourself)
10. [Update: free seats and distances](#10-update-free-seats-and-distances)

---

## 1. What the server offers

From Swagger, `GET /api/rides/search`:

| Param                                        | Required? | Meaning                                                      |
| -------------------------------------------- | --------- | ------------------------------------------------------------ |
| `originLat`, `originLng`, `destLat`, `destLng` | ✅        | Where from and where to (from `PlaceInput`)                  |
| `earliestDeparture`, `latestDeparture`       | optional  | A time window. Leave both out = every upcoming ride          |
| `seats`                                      | optional  | At least this many free seats (1-8). Default 1                |

It returns a **plain list** of rides (not paginated): only **SCHEDULED** rides with **at least `seats` free seats**
that **haven't departed**, **nearest first**, at most 100. The server picks the search distance itself (10, 25, 50,
then 100 km), and each ride comes with `pickupDistanceKm` and `dropDistanceKm` (see section 10). It **never** includes vehicle or driver details (you
get those after booking). After 60 searches a minute it answers **429**.

---

## 2. All the files

A new **rider module**, `features/rider/rides/` (same layout as every module):

```
src/features/rider/rides/
  api/ridesSchema.ts            searchFormSchema (form rules) + SearchRidesParams (request type)
  api/ridesApi.ts               searchRides(params, signal)
  hooks/useSearchRides.ts       TanStack Query + skipToken
  lib/search.ts                 toSearchParams() (+ tests)
  components/SearchForm.tsx     TanStack Form: From, To, When
  components/SearchResults.tsx  StartSearch, SearchResults (the list), RideResultCard
src/pages/rider/RiderSearchPage.tsx
src/lib/dates.ts                + toIstDayText() (+ test); isBeforeDepartureDay now uses it
src/routes/AppRoutes.tsx        + /rider/search
src/layouts/DashboardLayout.tsx + "Find a Ride" for riders
```

The results use the **shared** `rideSchema` (`features/shared/rides/`), the same one the driver's My Rides uses,
because a search result is a normal Ride (just without the `vehicle` part, which the schema already allows to be
missing).

---

## 3. The form's rules and the params type

`api/ridesSchema.ts`:

```ts
export const searchFormSchema = z
  .object({
    origin: z.custom<Place | null>((place) => place !== null, 'Choose where you start'),
    destination: z.custom<Place | null>((place) => place !== null, 'Choose where you are going'),
    dates: z.custom<DateTextRange>(),
  })
  .refine(… origin and destination must be different coordinates …)
```

- The same place rules as the ride form (you've seen `z.custom` and the object-level `.refine` there).
- `dates: z.custom<DateTextRange>()` with **no check function** = "any value of this type is fine". The dates are
  optional, so there's nothing to forbid. It's listed so the schema describes the whole form.
- `DateTextRange` (`{ from?: string; to?: string }`) comes from your `DateRangeFilter`, which the form reuses.

`SearchRidesParams` is a **plain TypeScript type** (we build it ourselves). The `?` on the two dates means they can
be left out.

---

## 4. Form values → search params: `toSearchParams`

The form talks in **days** (`"2026-11-20"`), the server in **moments** (ISO times). So a day range becomes a time
window:

```ts
if (dates.from) params.earliestDeparture = fromDateText(dates.from).toISOString()
if (dates.to) {
  const end = fromDateText(dates.to)
  end.setHours(23, 59, 59, 999)
  params.latestDeparture = end.toISOString()
}
```

```
"20 Nov – 21 Nov"  →  from 20 Nov 00:00:00.000  to  21 Nov 23:59:59.999   (the rider's clock)
```

- `fromDateText` gives **midnight at the start** of that day.
- `setHours(23, 59, 59, 999)` moves a Date to the **last millisecond** of its day, so rides late on the 21st count
  too.
- Then `.toISOString()` writes the exact moment for the server. (Fine here: we're sending a **moment**, not a
  calendar day.)
- `if (dates.from)`: no day chosen → the param is simply not added → the server returns every upcoming ride.

---

## 5. The hook: `skipToken` and AbortSignal

```ts
export function useSearchRides(params: SearchRidesParams | null) {
  return useQuery({
    queryKey: ['rider', 'rides', 'search', params],
    queryFn: params ? ({ signal }) => searchRides(params, signal) : skipToken,
    placeholderData: keepPreviousData,
  })
}
```

### `skipToken`: "don't fetch yet"

Before the first search, `params` is `null`, and there's nothing to search for. TanStack Query's **`skipToken`**
means "this query is switched off for now".

```ts
queryFn: params ? (…fetch…) : skipToken
```

reads as: "if we have params, here's how to fetch; otherwise, skip". You might wonder why not `enabled: false`
plus `searchRides(params!, …)`: with `skipToken`, TypeScript **knows** `params` isn't `null` inside the fetch
function, so we don't need the `!` ("trust me, it's not null"), which would hide mistakes.

### AbortSignal: cancelling an old search

Each search has its own **query key**, because the key includes `params`. Picture a rider who searches
"Kalupur → Iskcon", then, before the answer arrives, changes To and searches again:

```
search 1  ['rider','rides','search', {…Iskcon}]   ── sent… ✋ aborted (nobody needs it anymore)
search 2  ['rider','rides','search', {…Airport}]  ── sent ── answer shown
```

TanStack Query sees that the page now wants search 2, so it **presses the cancel button** (`signal`) of search 1.
`searchRides` passes that `signal` to `api()`, and axios stops the request. Without it, search 1 could even
arrive **after** search 2 and briefly show the wrong results.

This is the "list whose parameters change" case from `LEARN-zod-folders-abortsignal.md`, now for real.

### `keepPreviousData`

While search 2 loads, `data` still holds search 1's results and `isPlaceholderData` is `true`. The page uses
that to show **skeletons** instead of old results under a new search (the project's list rule).

---

## 6. Why we didn't use lodash

**lodash** is a toolbox of small helpers for arrays and objects (`groupBy`, `sortBy`, `uniqBy`, `debounce`…). The
plan was to use its `groupBy` to show the results under day headings ("20 Nov 2026", "21 Nov 2026").

We tried it, then **took it out**, because it wasn't needed:

- Every card **already shows its own date and time** ("20 Nov 2026, 9:30 am").
- The server already sends the rides **nearest first**, so a plain list is in a sensible order.
- Day headings added a library, a helper function and its tests, and the code was harder to follow than the
  benefit was worth.

That's a real lesson about libraries: **add one when it solves a problem you actually have.** Many lodash helpers
now have built-in JavaScript versions (`array.includes`, `array.flat()`, `Object.entries`, `structuredClone`…),
and we already have our own debounce hook (`useDebouncedValue`). If a later screen really needs grouping, sorting
by several fields, or deep comparison of objects, lodash is a good tool to reach for then.

`toIstDayText()` (added to `@/lib/dates` for the grouping) stayed: the cancel rule (`isBeforeDepartureDay`) now
uses it.

---

## 7. The form, the results and the page

### `SearchForm.tsx`

The same TanStack Form pattern as the ride form (`useForm` + `revalidateLogic` + `form.Field` + `LabeledField`),
with three fields: two `PlaceInput`s and your `DateRangeFilter` ("Any day" until a range is applied). It doesn't
search by itself; it hands the finished params to the page:

```ts
onSubmit: ({ value }) => onSearch(toSearchParams(value)),
```

The **Search** button shows a spinner while a search is running (`isSearching`).

### `SearchResults.tsx`

- `StartSearch`: the empty box before the first search ("Where are you going?").
- `SearchResults`: skeletons while loading (`rides` is `undefined`), "No rides found" for an empty list, or a
  count ("3 rides found, nearest first.") plus one card per ride, in the server's order.
- `RideResultCard`: departure time, the route (`RouteLine`), the total fare ("split among riders"), the free
  seats, and the **Book a seat** button (section 8).

### `RiderSearchPage.tsx`

```ts
const [params, setParams] = useState<SearchRidesParams | null>(null)
const { data, isError, error, isFetching, isPlaceholderData } = useSearchRides(params)

let results: ReactNode = <StartSearch />
if (isError) results = <FormAlert>{error.message}</FormAlert>
else if (params) results = <SearchResults rides={isPlaceholderData ? undefined : data} />
```

- The page **remembers the last search** (`params`). `onSearch={setParams}` passes React's setter straight to the
  form: when the form calls `onSearch(newParams)`, the page stores them, the hook gets new params, and the search
  runs.
- `isPlaceholderData ? undefined : data`: while a **new** search loads, show skeletons rather than the old
  results.

A possible refinement (not built): keeping the search in the **URL**, so a search can be bookmarked or shared and
survives a page reload, like the list filters elsewhere in the app.

---

## 8. Book a seat

The last endpoint: `POST /api/rides/{id}/bookings`. Everything here reuses things you already know.

### What the server says

- **No body**: the ride's id in the address is all it needs.
- **201** → the new booking (`id`, `status: CONFIRMED`, `costShare`…), checked with the shared `bookingSchema`.
- **409** → no free seat left, the ride isn't open any more, or it has departed.
- **429** → more than 10 booking attempts in a minute.
- **"Race-safe"**: if two riders press Book on the **last** seat at the same moment, the server lets exactly one
  win. The other gets a 409, and our dialog shows the server's message.

### The pieces

```ts
// api/ridesApi.ts
export function bookSeat(rideId: string): Promise<Booking> {
  return api(`/api/rides/${rideId}/bookings`, { method: 'POST', schema: bookingSchema })
}
```

It lives in the rider **rides** module (not bookings) because the button sits on the search results, and our rule
is that a module only imports from itself or shared places.

```ts
// hooks/useBookSeat.ts
onSettled: () => queryClient.invalidateQueries({ queryKey: ['rider'] }),
```

`['rider']` refreshes **every** rider query at once: the search results (`['rider', 'rides', 'search', …]`, now
with one seat fewer) and My Bookings (`['rider', 'bookings']`, now with the new booking). That's why query keys
start with the role.

```tsx
// components/SearchResults.tsx
<ConfirmDialog
  Icon={Ticket}
  variant="default"
  label="Book a seat"
  title="Book a seat on this ride?"
  description={…route, time, how the fare is shared…}
  dismissLabel="Not now"
  mutation={bookSeat}
  onConfirm={(close) =>
    bookSeat.mutate(ride.id, {
      onSuccess: () => {
        close('Seat booked')
        navigate('/rider/bookings')
      },
    })
  }
/>
```

The **same `ConfirmDialog`** as Cancel ride and Cancel booking: spinner while it runs, the server's error inside the
dialog, and `close(message)` closes it and shows a toast. After booking we go straight to **My Bookings**, where the
new booking shows the **driver's contact** (sent only for confirmed bookings).

### How the fare share works (from the server)

`costShare` = the ride's total fare split among its **confirmed** riders. When someone joins, everyone's share
goes down; when someone cancels, it goes up. The server recalculates it, so My Bookings always shows the current
share.

---

## 9. Try it yourself

1. Log in as a **rider** → **Find a Ride**. Press **Search** with nothing chosen: two red messages.
2. Choose two places a driver has a ride between (post one as a driver first if needed) and search. The rides
   come nearest first.
3. **Watch the abort.** DevTools → Network, filter `search`, and set throttling to **Slow 4G**. Search, then
   quickly change **To** and search again. The first request shows as **(canceled)**.
4. **See the params.** Click the `search` request → **Payload** (or the URL): the four coordinates, plus
   `earliestDeparture` / `latestDeparture` only when you chose dates.
5. **Change the window.** In `lib/__tests__/search.test.ts`, change the range to a single day
   (`from` and `to` the same) and work out what `earliestDeparture` and `latestDeparture` should be. Run `npm test`.
6. **Book a seat.** Search, press **Book a seat**, confirm. You land on **My Bookings** with the new booking and the
   driver's phone. Search again: that ride now has one free seat fewer (`invalidateQueries(['rider'])`).
7. **See the 409.** As a driver, post a ride with your smallest vehicle. Book seats until it's full (or ask a
   friend's rider account to). A full ride drops out of the search; one that fills while your dialog is open
   answers with the server's 409 message inside the dialog.

---

## 10. Update: free seats and distances

The backend added two things to `GET /api/rides/search`. Here's how each one went into the app, layer by layer.

### What changed on the server

| New | What it is |
| --- | --- |
| `seats` param (1-8) | "only rides with **at least** this many free seats" |
| `pickupDistanceKm`, `dropDistanceKm` in each result | how far (straight line) the ride starts from **your** start, and ends from **your** end |
| sort order | **nearest first** (pickup + drop distance), then departure time. It used to be soonest first. |
| radius | the server widens it itself, 10 → 25 → 50 → 100 km, until it finds 5 rides (`radiusKm` is gone) |

**Why "Free seats" and not "Seats":** booking (`POST /api/rides/{id}/bookings`) still has no body, so it always
books **one** seat. `seats` only **filters** the search. The label "Free seats", the options "2+" and the hint
"Each booking is for one seat." keep the rider from thinking they booked 2.

### The files, in the order we changed them

| # | File | Change | Why |
| - | ---- | ------ | --- |
| 1 | `rider/rides/api/ridesSchema.ts` | `searchRideSchema = rideSchema.extend({ pickupDistanceKm, dropDistanceKm })`, `SEAT_OPTIONS`, `seats` in the form schema and in `SearchRidesParams` | Zod **drops fields it doesn't know**: without `.extend()` the distances would vanish |
| 2 | `rider/rides/api/ridesApi.ts` | `searchRides` checks with `z.array(searchRideSchema)` and returns `SearchRide[]` | the cards can now use the distances, with full types |
| 3 | hook + query key | **nothing** | the params (seats included) are already part of the key, so "2+ seats" is cached separately |
| 4 | `rider/rides/rides.ts` | `toSearchParams` adds `seats: Number(seats)` only when it's above 1 | the form holds text (`"2"`), the server wants a number; 1 is the default, so it's left out |
| 5 | `components/SearchForm.tsx` | a `<form.Field name="seats">` with a shadcn `Select`, default `'1'` | same pattern as the seats picker in the vehicle form |
| 6 | `components/SearchResults.tsx` | cards take `SearchRide`; "0.9 km from your start · 2.5 km from your end"; "nearest first" | show what the server now sends |
| 7 | `__tests__/rides.test.ts`, `__tests__/ridesSchema.test.ts` | seats → number; the **real** response keeps both distances | — |

**The page didn't change.** `RiderSearchPage` and `RidesMap` still work with `Ride`. A `SearchRide` is a `Ride` with
two extra fields, so TypeScript accepts it anywhere a `Ride` is expected.

**TypeScript as a checklist.** Adding `seats` to the form schema made the old tests fail to compile ("Property
'seats' is missing"). When a shape changes, run `npx tsc -b` (or `npm run check`). The red errors are the list of
places still using the old shape.

### Try it

1. **Find a Ride** → search a route. Each card shows the two distances, and the list says "nearest first".
2. Set **Free seats** to **3+** and search again. Network → the `search` request's URL now ends in `&seats=3`.
   Rides with only 1 or 2 free seats are gone.
3. Set it back to **1+**: `seats` disappears from the URL (1 is the server's default).

