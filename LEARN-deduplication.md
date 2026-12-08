# Request deduplication (ask the server once, share the answer)

1. [The problem](#1-the-problem)
2. [The idea: a request has a name](#2-the-idea-a-request-has-a-name)
3. [Deduplication vs caching](#3-deduplication-vs-caching)
4. [Building it by hand (to see there's no magic)](#4-building-it-by-hand)
5. [Where it happens in Pool](#5-where-it-happens-in-pool)
6. [Rules that keep it working](#6-rules-that-keep-it-working)
7. [Try it yourself](#7-try-it-yourself)

---

## 1. The problem

Several components often need the **same** data at the **same** time. With a plain `fetch` in a `useEffect`,
each one sends its own request:

```tsx
function VehicleCount() {
  const [vehicles, setVehicles] = useState([])
  useEffect(() => {
    fetch('/api/vehicles').then((r) => r.json()).then(setVehicles)
  }, [])
  // …
}
// Used in the sidebar AND on the page → 2 identical requests.
```

React's `<StrictMode>` makes it worse in development: it mounts every component **twice** on purpose (to catch
bugs), so that's 4 requests for one list.

---

## 2. The idea: a request has a name

Give every request a **key** (a name). Before sending, check: "is a request with this name already running?"

- **Yes** → don't send another one. Wait for the one already running and share its answer.
- **No** → send it and remember it under that name.

In TanStack Query the name is the `queryKey`:

```ts
useQuery({ queryKey: ['driver', 'vehicles'], queryFn: … })
```

Every component asking for `['driver', 'vehicles']` gets the **same** request and the **same** data.

---

## 3. Deduplication vs caching

The key gives you two different things:

| | When | What happens |
|---|---|---|
| **Deduplication** | Same key asked **while** the request is still running | Only one request goes out; everyone waits for it |
| **Caching** | Same key asked **after** the answer came back | The saved answer is reused, no request at all |

How long a saved answer counts as "fresh" is `staleTime`. Ours is 30 s for every query (`src/lib/queryClient.ts`).
After that the data is **stale**: it's still shown instantly, but one request goes out in the background to
refresh it. This is called **stale-while-revalidate**.

---

## 4. Building it by hand

The core of deduplication is a `Map` from key → running promise:

```ts
const running = new Map<string, Promise<unknown>>()

function dedupedFetch(url: string) {
  const pending = running.get(url)
  if (pending) return pending // someone already asked: share their promise

  const request = fetch(url)
    .then((r) => r.json())
    .finally(() => running.delete(url)) // done: the next call sends a fresh request
  running.set(url, request)
  return request
}
```

Call it 3 times at once → 1 request, 3 callers get the same answer. Add "keep the answer for 30 s after
`finally`" and you have caching too. TanStack Query does this, plus retries, cancelling, refetch on window focus,
and re-rendering every component that uses the key.

---

## 5. Where it happens in Pool

We never wrote dedupe code: it comes free from using `useQuery` with keys from `QUERY_KEYS`.

| Key | Used by | What you get |
|---|---|---|
| `['driver', 'vehicles']` | `DriverVehiclesPage`, `DriverPostRidePage`, `DriverEditRidePage` (all via `useMyVehicles`) | Switching between them within 30 s sends no request |
| `['driver', 'rides']` | `DriverRidesPage`, `DriverEditRidePage` (via `useMyRides`) | Edit ride opens instantly after the rides list |
| `['places', text]` | `PlaceInput` | Typing a place you already searched sends no request |
| any key | every page, under `<StrictMode>` | The double mount in development still sends **1** request |

---

## 6. Rules that keep it working

- **Keys only from `QUERY_KEYS`.** If one hook wrote `['driver', 'vehicles']` and another `['vehicles', 'driver']`,
  they'd be two different names: two requests, two caches that can disagree.
- **Put everything the request depends on into the key.** `QUERY_KEYS.admin.users(params)` includes page and
  filters, so page 1 and page 2 are cached separately and never mixed up.
- **Mutations invalidate keys** (`invalidateQueries`) so cached data gets refreshed after a change.

---

## 7. Try it yourself

Log in as a driver, open DevTools → **Network**, filter by `vehicles`.

1. **Double mount:** reload on **My vehicles** → 1 request (React mounted the page twice).
2. **Shared cache:** go to **Post a ride** within 30 s → no request; the vehicle dropdown fills instantly.
3. **Stale-while-revalidate:** wait over 30 s, switch again → data shows instantly **and** 1 background request.
4. **React Query Devtools** (flower button, bottom right): each row is one key; watch it turn from *fresh* to
   *stale* after 30 s.
