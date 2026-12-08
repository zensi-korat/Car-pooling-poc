# The big guide: how Pool works, and how we connect it to the backend

This is the "zoomed out" note. The other LEARN files explain one feature each. This one explains the
**pattern** behind all of them, so you can repeat it here and take it to your next React project.

Read it in order the first time. Later, jump to the **checklists** (sections 9 and 10).

---

## 1. React in five sentences

1. A **component** is a function that returns what the screen should look like (`<RideCard ride={ride} />`).
2. **Props** are the inputs a parent gives it. **State** (`useState`) is memory the component keeps for itself.
3. When props or state change, React **calls the function again** (a "re-render") and updates the screen.
4. A **hook** is a function whose name starts with `use` (`useState`, `useQuery`, `useMyRides`). Hooks give a
   component memory or side effects. They must be called at the top of the component, never inside an `if`.
5. The screen is a **result of the data**. You never "go and change the button text". You change the data,
   and React redraws.

Everything below is about one question: **where does the data come from, and how does it stay correct?**

---

## 2. How the app starts (`src/main.tsx`)

```
<StrictMode>                      dev-only checks (runs effects twice to catch bugs)
  <QueryClientProvider>           the cache for all server data (TanStack Query)
    <BrowserRouter>               reads the URL, decides which page to show
      <ThemeProvider>             light / dark
        <AuthProvider>            "who is logged in?" (calls GET /api/auth/me once)
          <App />                 AppRoutes + the toast area
```

A **Provider** puts something in a shared place that every component inside it can read. The order matters:
`AuthProvider` uses the query cache (to empty it on logout), so it sits *inside* `QueryClientProvider`.

Then `AppRoutes` picks the page:

```
/login, /signup            → GuestRoute      (logged in? go away)
everything else            → ProtectedRoute  (logged out? go to /login; phone not verified? /verify-phone)
  → DashboardLayout        (sidebar + ErrorBoundary around the page)
    → RoleRoute DRIVER     /driver/rides, /driver/rides/new, …
    → RoleRoute RIDER      /rider/search, /rider/bookings
    → RoleRoute ADMIN      /admin/users, …
```

---

## 3. The journey of one request

Example: the driver opens **My Rides**.

```
DriverRidesPage            (page: thin, just wires things)
   │ calls
   ▼
useMyRides()               (hook: TanStack Query: cache, loading, error, refetch)
   │ calls
   ▼
listMyRides(signal)        (api function: the ONLY place that knows the URL)
   │ calls
   ▼
api('/api/rides/mine', { signal, schema })      (src/services/api/axiosClient.ts)
   │  • adds cookies (withCredentials)
   │  • adds X-Requested-With on POST/PATCH/… (the server's CSRF rule)
   │  • 15 s timeout
   ▼
Vite proxy (dev)  →  backend on Render
   ▼
response
   │  • 401? try ONE silent refresh, then resend the request
   │  • 4xx/5xx/offline? turn it into an ApiError with the server's own message
   │  • 2xx? check the shape with Zod; wrong shape → ApiError 'InvalidResponseError'
   ▼
TanStack Query stores it under the key ['driver', 'rides']
   ▼
MyRidesList draws it (skeleton while loading, FormAlert on error, Empty when there are none)
```

**The key idea: each layer has one job.** The page doesn't know URLs. The api function doesn't know about
loading spinners. The component doesn't know about cookies. That's why every module looks the same.

---

## 4. The five layers of a module (the recipe)

Every module has the same folders (`src/features/<role>/<module>/`):

| Layer | File | Its one job | Example |
|---|---|---|---|
| 1. Shape | `api/<module>Schema.ts` | What the server sends back (Zod) + the types | `rideSchema`, `type Ride` |
| 2. Request | `api/<module>Api.ts` | One function per endpoint. Only place with URLs | `createRide(body)` |
| 3. Hook | `hooks/useXxx.ts` | Caching, loading, refreshing after changes | `useMyRides()`, `useCreateRide()` |
| 4. Rules | `lib/*.ts` + tests | Pure logic: no React, no HTTP | `getRideActions(ride, now)` |
| 5. UI | `components/*.tsx` + `pages/` | Draws the data, calls the hooks | `RideCard`, `DriverRidesPage` |

### Adding a new endpoint, step by step

Say the backend adds `GET /api/rides/{id}/reviews`.

**Step 1: look at a REAL response first.** Not the Swagger example. Open the network tab or use curl.
Swagger is often wrong about `null`, numbers sent as text, or missing fields.

**Step 2: describe it with Zod** in `api/<module>Schema.ts`:

```ts
export const reviewSchema = z.object({
  id: z.string(),
  rating: z.number(),
  comment: z.string().nullable(), // the real data had null here
  createdAt: z.string(),
})
export type Review = z.infer<typeof reviewSchema> // the type comes FROM the schema, never written twice
```

**Step 3: write the request function** in `api/<module>Api.ts`. Write the server's rules in the comment
(status codes and when they happen). You will thank yourself later.

```ts
const reviewsSchema = z.array(reviewSchema)

// GET /api/rides/{id}/reviews → newest first. 404 unknown ride, 403 not your ride.
export function listReviews(rideId: string, signal?: AbortSignal): Promise<Review[]> {
  return api(`/api/rides/${rideId}/reviews`, { signal, schema: reviewsSchema })
}
```

**Step 4: wrap it in a hook.** A GET is a `useQuery`. A POST/PATCH/DELETE is a `useMutation`.

```ts
export function useReviews(rideId: string) {
  return useQuery({
    queryKey: ['driver', 'rides', rideId, 'reviews'], // role first, then the thing, then its params
    queryFn: ({ signal }) => listReviews(rideId, signal),
  })
}
```

**Step 5: use it in a component** and draw **all four states**: loading, error, empty, data.

```tsx
const { data, isError, error } = useReviews(ride.id)

if (isError) return <FormAlert>{error.message}</FormAlert>     // the server's own words
if (!data) return <Skeleton className="h-24" />
if (data.length === 0) return <p>No reviews yet.</p>
return data.map((review) => <ReviewRow key={review.id} review={review} />)
```

**Step 6: any logic that decides something** ("can this be edited?") goes in `lib/` as a pure function
with a test. Then run `npm run check`.

That is the whole recipe. Every module in this project was built with these six steps.

---

## 5. The HTTP client: things solved ONCE for the whole app

`src/services/api/axiosClient.ts` is the most important file in the project. Because every request goes
through `api()`, these problems are solved in one place instead of in 40 components:

| Problem | How `api()` solves it |
|---|---|
| Login lives in **httpOnly cookies** (JavaScript can't read them, so they can't be stolen by a script) | `withCredentials: true` sends them on every request |
| The server wants a CSRF header on writes | A request interceptor adds `X-Requested-With` to every non-GET |
| A request hangs forever | `timeout: 15_000` |
| The access token expired (401) | The response interceptor calls `/api/auth/refresh` once and resends the request |
| 5 requests get a 401 at the same time | They **share one refresh** (`refreshing ??= …`), because the refresh token works only once |
| The refresh also fails (session really over) | `onSessionExpired()` → AuthProvider logs out → ProtectedRoute sends you to /login |
| Every error looks different (axios error, string body, JSON body, offline) | All become **one `ApiError`** with `status`, `code`, and the server's `message` |
| The server sent an unexpected shape | Zod catches it: a friendly message for the user, the exact mismatch in the console for you |
| `204 No Content` gives an empty string | Normalised to `undefined` |

`ApiError.status === 0` means "the request never reached the server" (offline, timeout, CORS).

**Third-party APIs are different.** LocationIQ (`placesApi.ts`) uses plain `axios`, not `api()`. Our
`api()` sends our cookies and treats a 401 as "our session expired". Both are wrong for someone else's
server. Rule: **your own backend goes through your client; other APIs get their own small function.**

---

## 6. Server state with TanStack Query

### Why not `useEffect` + `useState`?

You could fetch in a `useEffect` and keep the result in `useState`. You'd then have to handle loading,
errors, cancelling, caching, refetching after changes, and two components asking for the same thing. All
by hand, in every component. TanStack Query does all of that. **Server data lives in the query cache;
`useState` is only for UI things** (is the dialog open, which tab, the text being typed).

### Queries (reading)

```ts
useQuery({
  queryKey: ['admin', 'users', params], // the cache's name for this data. Different params = different entry
  queryFn: ({ signal }) => listUsers(params, signal), // signal cancels the request if it's no longer needed
  placeholderData: keepPreviousData, // page 2 loading? keep showing page 1 instead of an empty table
})
```

Global defaults (`src/lib/queryClient.ts`):

- `staleTime: 30_000`: the data counts as fresh for 30 s, so going back to a page doesn't refetch at once.
- `retry`: **only** for offline (status 0) or 5xx, and only once. A 400/403/404 would give the same answer again.

Don't fetch yet:

- `enabled: query.length >= 3` (place search waits for 3 letters)
- `queryFn: params ? … : skipToken` (Find a ride waits until the first search)
- `useRideBookings(ride.id, open)` fetches only while the side panel is open

### Mutations (writing)

```ts
export function useCancelRide() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: cancelRide,
    // Success OR failure: the server's data may have changed, so mark the lists as old.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['driver', 'rides'] }),
  })
}
```

In the component, close the dialog or navigate with the **per-call** `onSuccess`:

```ts
cancel.mutate(ride.id, { onSuccess: () => close('Ride cancelled') })
```

**Why keys start with the role:** `invalidateQueries({ queryKey: ['rider'] })` refreshes *everything* that
starts with `'rider'`. Booking a seat refreshes both the search results and My Bookings in one line.

---

## 7. Auth and access

- **On load:** `AuthProvider` calls `GET /api/auth/me`. Until it answers, the status is `'loading'` and the
  guards show "Checking your session…". **Never decide "logged out" before the server answers**, or a
  logged-in user sees the login page flash on every refresh.
- **AuthState is a union:** `'authenticated'` always has a `user`, the other two never do. TypeScript then
  stops you from reading `user.name` without checking first.
- **Guards** (`src/routes/guards.tsx`): `ProtectedRoute`, `GuestRoute`, `RoleRoute`.
- **Role checks in the UI are for comfort, not security.** The server answers 403 anyway. We hide pages and
  buttons so users don't click things that can't work.
- **Logout clears the query cache** (`queryClient.clear()`), so the next person on the same browser never
  sees the previous user's rides.
- **Redirect after login is checked** (`redirectTarget`): only paths in our app (`/rides`), never
  `//evil.com`. That is an "open redirect" attack.

---

## 8. State in the URL

Page, page size and filters live in the URL (`?page=2&role=RIDER`), through `useListParams`. Why:

- Refresh the page → same filters. Share the link → same view. Back button → previous filters.
- Defaults are **left out** of the URL so it stays short.

But the URL is **user input**: anyone can type `?role=KING&page=-5`. So each module has a safe reader
(`lib/filters.ts`) that turns anything unknown into `undefined`, using the Zod enum's `.options` as the
list of allowed values. Without it, a hand-typed URL would make the server answer 400.

---

## 9. The edge cases we met (and where we handled them)

This is the list to remember. Most bugs in real apps come from one of these.

### Network and server

| Edge case | What goes wrong | What we did | Where |
|---|---|---|---|
| Offline / server asleep (Render free tier) | Spinner forever, or a raw axios error | Timeout + `ApiError` status 0 + one retry | `axiosClient.ts`, `queryClient.ts` |
| Server sends an unexpected shape | `undefined is not a function` deep in a component | Zod check → friendly message + console details | `parseResponse` |
| Server says why it failed | We invent a vague "Error!" | Always show the **server's** message (`FormAlert`, `error.message`) | everywhere |
| Validation errors per field | `{ details: { phone: [...] } }` unreadable | `summarize()` turns it into one sentence | `axiosClient.ts` |
| Token expired mid-use | User kicked out while working | Silent refresh + resend | interceptor |
| Several 401s at once | Refresh token used twice, second fails | One shared refresh promise | `refreshSession` |
| 429 too many requests | Rate limited (LocationIQ: 2/s) | Debounce typing; cache places forever (`staleTime: Infinity`) | `usePlaceSuggestions` |
| Two riders want the last seat | Both think they booked | The server decides (409); we show its message and refresh | `useBookSeat` |

### Timing and React

| Edge case | What goes wrong | What we did | Where |
|---|---|---|---|
| User types fast in a search box | A request per letter; old answers arrive after new ones | Debounce + `signal` (old requests are cancelled) | `useDebouncedValue`, every `queryFn` |
| Leaving a page mid-request | Wasted request, state set on a gone component | `signal` from TanStack Query / `AbortController` | `AuthProvider`, hooks |
| StrictMode runs effects twice in dev | Double `/me` call, "logged out" flash | Abort in the cleanup, ignore aborted errors | `AuthProvider` |
| Double-click on Save | Two rides posted | Button `disabled` + spinner while `isPending` | `RideForm`, `ConfirmDialog` |
| Next page loading | Table flashes empty | `keepPreviousData` + skeleton on `isPlaceholderData` | list hooks |
| Data changed by a mutation | Old numbers on screen | `invalidateQueries` in `onSettled` | mutation hooks |
| Dialog closes before the request ends | Error has nowhere to show | Plain Button, close only in `onSuccess` | `ConfirmDialog` |
| A component crashes while drawing | White screen, whole app dead | `ErrorBoundary` around the page; sidebar keeps working | `DashboardLayout` |

### Data and rules

| Edge case | What goes wrong | What we did | Where |
|---|---|---|---|
| Dates and time zones | `toISOString()` turns 20 Nov in India into 19 Nov | Local-day helpers; IST for the server's day rules | `src/lib/dates.ts` |
| "Can I cancel?" depends on the server's rule | Button shown, server says 409 | Copy the rule into a tested pure function, but **the server stays the boss** | `getRideActions` |
| Money | `0.1 + 0.2` floating-point errors | Send and receive money as text (`"1200.00"`), format with `Intl.NumberFormat` | `toRideBody`, `formatFare` |
| Numbers sent as text | `"23.02"` is not a number | `z.coerce.number()` | `placesSchema` |
| Server adds a new status later | App crashes on an unknown value | `Record<string, X>` + `??` fallback where the server may grow | `badges.tsx` |
| Bad values in the URL | 400 from the server | Safe readers | `lib/filters.ts` |
| Nothing to show | A blank area that looks broken | An `Empty` state that says why and what to do | lists, `NoApprovedVehicle` |
| No "get one" endpoint | Edit page has nothing to load | Find it in the cached list | `DriverEditRidePage` |

### Security

| Edge case | What we did |
|---|---|
| Tokens stolen by a script (XSS) | httpOnly cookies: JavaScript never sees the token |
| Another site posting as the user (CSRF) | `X-Requested-With` header on writes |
| Open redirect after login | `redirectTarget` accepts only our own paths |
| Previous user's data after logout | `queryClient.clear()` |
| Secrets in the frontend | Anything `VITE_*` is **public** (it's in the JS bundle). The LocationIQ key is fine only because it's restricted to our domain |
| CORS | In dev the Vite proxy makes the backend look like the same origin |

---

## 10. The checklist for ANY project

Copy this into your next project. Everything here is independent of Pool.

### Before you write code for an endpoint

- [ ] Did I see a **real** response (not just the docs)? Which fields can be `null`?
- [ ] What are the **error codes** and when do they happen? (400, 401, 403, 404, 409, 429)
- [ ] Is it paginated? Does it take filters? Which values are allowed?
- [ ] Is there a **rate limit**? Does typing trigger it?
- [ ] Are there **time rules** ("only before the departure day")? In which time zone?
- [ ] Is money or a decimal involved? Text or number?

### The app's foundation (set up once)

- [ ] One HTTP client. Nothing else calls `axios`/`fetch` for your own backend.
- [ ] One error type with the server's message. One function to show it.
- [ ] Response checking (Zod) at the edge, so bad data never reaches components.
- [ ] Timeout, auth refresh (shared), logout clears the cache.
- [ ] A query library (TanStack Query) for server data, with sensible `staleTime` and `retry`.
- [ ] Env values in one file (`config/env.ts`). Remember `VITE_*` values are public.
- [ ] An ErrorBoundary around pages.

### Every screen

- [ ] **Four states:** loading (skeleton), error (server message), empty (explains why), data.
- [ ] Buttons that send a request: disabled + spinner while pending.
- [ ] After a change: refresh the affected data (invalidate), then close/navigate on success.
- [ ] Destructive actions (cancel, delete): a confirm dialog that says what will happen.
- [ ] Filters and pages in the URL, read safely.

### Every rule

- [ ] Rules as **pure functions** in `lib/`, with tests. No React, no HTTP inside them.
- [ ] The UI rule is a copy of the server's rule for comfort. **The server is the truth**: always handle
      its refusal too.

---

## 11. Beginner mistakes to avoid (we avoided all of these)

1. **Fetching in `useEffect` + `useState`.** Use a query library.
2. **Calling URLs from components.** Keep them in `api/*Api.ts`.
3. **Writing types by hand next to the API.** Derive them from the schema (`z.infer`).
4. **Copying server data into `useState`.** The cache already holds it; a copy goes stale.
5. **Inventing error messages.** Show the server's.
6. **Trusting the URL or `location.state`.** Read them safely.
7. **`new Date().toISOString().slice(0, 10)` for "today".** It's the UTC day, not the user's.
8. **Only drawing the happy path.** Every list has loading, error and empty too.
9. **Hiding a button and calling it security.** The server must check too.
10. **Over-building.** No helper, wrapper or file until a second place needs it.

---

## 12. Where to read more in this repo

| Topic | File |
|---|---|
| Steps 1–16: the client, auth, refresh, routing | `LEARN.md` |
| First list: TanStack Query, pagination, URL filters | `LEARN-admin-users.md` |
| Roles and RBAC | `LEARN-driver-vehicles.md` |
| Zod, folder structure, AbortSignal | `LEARN-zod-folders-abortsignal.md` |
| Mutations, confirm dialogs, side panel | `LEARN-driver-rides.md` |
| Forms with TanStack Form | `LEARN-post-a-ride-tanstack-form.md` |
| Editing with a filled form | `LEARN-edit-ride.md` |
| Search, booking, race for the last seat | `LEARN-find-a-ride.md` |
| A third-party API (LocationIQ) | `LEARN-places-locationiq.md` |
| Crash safety | `LEARN-error-boundary.md` |
