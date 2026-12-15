# Notifications: API, query keys and hooks

Every logged-in user (rider, driver, admin) gets in-app notifications, like "Your booking is confirmed" or
"Your ride was cancelled". Because **more than one role** uses them, the module lives in
`src/features/shared/notifications/`.

```
features/shared/notifications/
  api/notificationsSchema.ts     what the server sends back (Zod), plus types
  api/notificationsApi.ts        one function per endpoint
  hooks/useNotifications.ts      the list
  hooks/useUnreadCount.ts        the bell badge number
  hooks/useMarkNotificationRead.ts
  hooks/useMarkAllNotificationsRead.ts
```

## The endpoints

| Endpoint | Gives back | Our function |
| --- | --- | --- |
| `GET /api/notifications?page&pageSize` | `{ items, total, page, pageSize }` | `listNotifications` |
| `GET /api/notifications/unread-count` | `{ count }` | `getUnreadCount` |
| `POST /api/notifications/{id}/read` | nothing (204) | `markNotificationRead` |
| `POST /api/notifications/read-all` | `{ updated }` | `markAllNotificationsRead` |
| `GET /api/notifications/stream` | a live stream of events | `openNotificationStream` |

---

## Layer 1: the schemas (`notificationsSchema.ts`)

A **schema** describes the shape of what the server sends. `api()` checks every response against it. If the
server sends something different, we get a clear `InvalidResponseError` instead of a weird crash later.

All schemas of the module live in this one file, even the tiny ones:

```ts
export const unreadCountSchema = z.object({ count: z.number() }) // { count: 3 }
export const readAllSchema = z.object({ updated: z.number() }) // { updated: 5 }
```

The field names must match the server **exactly**. Our first version had `unreadCount` instead of `count`, so
every call would have failed the check. Always compare with a real response (DevTools → Network tab).

---

## Layer 2: the request functions (`notificationsApi.ts`)

### Two simple ones: `return api(...)`

```ts
export function listNotifications(params, signal): Promise<Page<Notification>> {
  return api('/api/notifications', { params, signal, schema: notificationsPageSchema })
}
```

`api()` returns a **Promise**: a box that will hold the answer *later*, when the server replies. Here we
want exactly what the server sends (the whole page), so we just hand that box straight back.

### The two that were confusing: `async` + `await`

Look at what the server sends, and what the rest of the app actually needs:

| Function | Server sends | The app wants |
| --- | --- | --- |
| `getUnreadCount` | `{ count: 3 }` | just `3` (for the badge) |
| `markAllNotificationsRead` | `{ updated: 5 }` | just `5` |

So these functions have to **open the box, take one value out, and return only that**. You can't take a value
out of a Promise straight away, because the answer hasn't arrived yet. You have to *wait* for it. That's what
`async` and `await` do:

```ts
export async function getUnreadCount(signal?: AbortSignal): Promise<number> {
  const { count } = await api('/api/notifications/unread-count', { signal, schema: unreadCountSchema })
  return count
}
```

Read it line by line:

1. `async function`: "this function waits for something inside it". An `async` function **always returns a
   Promise**, so its return type is still `Promise<number>`, not `number`.
2. `await api(...)`: "pause here until the server answers". After the `await`, we have the real object
   `{ count: 3 }`, not a box any more.
3. `const { count } = ...`: **destructuring**. It takes the `count` field out of the object. It's the same as
   writing:
   ```ts
   const response = await api(...)
   const count = response.count
   ```
4. `return count`: we return `3`. Because the function is `async`, the caller gets `Promise<number>` holding `3`.

`markAllNotificationsRead` is the same idea with `updated`:

```ts
export async function markAllNotificationsRead(): Promise<number> {
  const { updated } = await api('/api/notifications/read-all', { method: 'POST', schema: readAllSchema })
  return updated
}
```

### Without `async`, the same thing written with `.then`

If `await` still feels like magic, this does exactly the same:

```ts
export function getUnreadCount(signal?: AbortSignal): Promise<number> {
  return api('/api/notifications/unread-count', { signal, schema: unreadCountSchema }).then((data) => data.count)
}
```

`.then(fn)` means "when the box is filled, run `fn` on what's inside". `async`/`await` is just an easier way to
write `.then`, top to bottom, like normal code. We use `await` in this project.

### And `markNotificationRead`?

```ts
export async function markNotificationRead(id: string): Promise<void> {
  await api(`/api/notifications/${id}/read`, { method: 'POST' })
}
```

The server answers **204 No Content**: success, but no body. So there's nothing to check (no `schema`) and
nothing to return (`Promise<void>`). We still `await`, so the function only finishes once the server has said
yes. If the server answers with an error (404), the `await` **throws** and the mutation shows the error.

Two details:

- The backticks in `` `/api/notifications/${id}/read` `` make a **template literal**, which puts the real id
  into the URL. With normal quotes, `'{id}'` would be sent as the letters `{id}`.
- Only GET functions take `signal`. TanStack Query cancels *reads* it no longer needs, but never cancels a
  POST you asked for.

---

## Layer 3: query keys (`src/constants/queryKeys.ts`)

```ts
notifications: {
  all: ['notifications'],
  list: (params: unknown) => ['notifications', 'list', params],
  unreadCount: ['notifications', 'unread-count'],
},
```

A **query key** is the name TanStack Query saves an answer under, in its cache. Keys work like folders:

```
['notifications']                        ← all
  ['notifications', 'list', { page: 1 }]
  ['notifications', 'list', { page: 2 }]
  ['notifications', 'unread-count']
```

When we say "refresh `['notifications']`", TanStack refreshes **every key that starts with it**: every page of
the list *and* the badge count. That's why we have `all`.

`list` is a function because each page is a different answer. Page 1 and page 2 must be saved separately.

Most of our keys start with a role (`admin`, `driver`, `rider`). Notifications don't, because they belong to
*whoever is logged in*, whatever their role. That's safe: logging out runs `queryClient.clear()`
(in `authStore.ts`), so the next person never sees the previous person's notifications.

---

## Layer 4: the hooks

Components never call `listNotifications` directly. They use a **hook**, and TanStack Query takes care of
loading state, errors, caching and refreshing.

### Reading data: `useQuery`

```ts
export function useNotifications(params: ListNotificationsParams) {
  return useQuery({
    queryKey: QUERY_KEYS.notifications.list(params),
    queryFn: ({ signal }) => listNotifications(params, signal),
    placeholderData: keepPreviousData,
  })
}
```

- `queryKey`: where to save the answer.
- `queryFn`: how to get the answer. TanStack gives us a `signal` to pass on, so it can cancel a request
  nobody needs any more (for example, you clicked to page 3 before page 2 arrived).
- `placeholderData: keepPreviousData`: while page 2 loads, keep showing page 1 instead of flashing empty.

`useUnreadCount` is the same, without params or paging.

In a component:

```tsx
const { data: count = 0 } = useUnreadCount()
// count is a number: 0 until the answer arrives, then the real value
```

### Changing data: `useMutation`

```ts
export function useMarkNotificationRead() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: markNotificationRead,
    onSettled: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.notifications.all }),
  })
}
```

- `mutationFn`: the function that changes data on the server.
- `onSettled`: runs after the request finishes, **success or error**. `invalidateQueries` says "the
  saved answers under `['notifications']` are out of date, fetch them again". So after marking one read, the
  list (that row is no longer bold) and the badge (one fewer) both refresh by themselves.
- Why `onSettled` and not `onSuccess`? Even if the request fails, the server may have changed something. Fetching
  again means the screen always matches the server.

In a component:

```tsx
const markRead = useMarkNotificationRead()
markRead.mutate(notification.id)
```

`useMarkAllNotificationsRead` is identical, with `markAllNotificationsRead` and no argument:
`markAllRead.mutate()`.

---

## How it all connects

```
Component            useUnreadCount()
   ↓                       ↓
Hook                 useQuery({ queryKey, queryFn })
   ↓                       ↓
Request function     getUnreadCount(signal)   → await, unwrap { count } → 3
   ↓                       ↓
api()                GET /api/notifications/unread-count  (+ Zod check)
```

---

## Layer 5: the UI (`components/NotificationsBell.tsx`)

The bell sits on the right of the dashboard header (`DashboardLayout.tsx`), so every role sees it on every page.
One file holds three small components:

| Component | Job |
| --- | --- |
| `NotificationsBell` | the bell button + count badge, the popover, the "Mark all as read" button |
| `NotificationList` | loads the latest 10 and shows skeleton / error / empty / rows |
| `NotificationRow` | one notification: dot + bold title while unread, body, time |

### Controlled popover: `open` + `onOpenChange`

```tsx
const [open, setOpen] = useState(false)
<Popover open={open} onOpenChange={setOpen}>
```

Normally a shadcn `Popover` opens and closes by itself. Here **we** keep the open/closed state, because clicking a
notification must close it from code (`setOpen(false)`) before going to its page. Radix still calls
`onOpenChange` when you click the bell, click outside or press Esc, so all of that keeps working.

### The list only loads while the popover is open

```tsx
{open && <NotificationList onOpen={openNotification} />}
```

`useNotifications` lives inside `NotificationList`, so the hook only runs when that component is on screen.
The badge count (`useUnreadCount`) runs all the time, because the bell is always visible. The list doesn't need to.

### Clicking a notification

Clicking a row **only marks it as read**: the popover stays open and the page doesn't change.

```tsx
<NotificationList onMarkRead={(id) => markRead.mutate(id)} />

// in NotificationRow
onClick={() => {
  if (unread) onMarkRead(notification.id)
}}
```

- Already read? Nothing happens (no pointless request).
- `onMarkRead` is passed down from `NotificationsBell` → `NotificationList` → `NotificationRow`. The mutation hook
  lives at the top, and the rows just call the function they're given.
- When the request settles, `['notifications']` refreshes: the dot disappears, the title stops being bold, and the
  badge drops by one.

There are two kinds of "mark as read":

| Action | Endpoint | Marks |
| --- | --- | --- |
| Click one notification | `POST /api/notifications/{id}/read` | only that one (if it's still unread) |
| "Mark all as read" button | `POST /api/notifications/read-all` | every unread one |

Why no navigation? The server's `link` paths aren't pages in our app, so following them led to **Not Found**.
We tried picking a page from the notification type, then decided to keep the click simple.

### The badge

```tsx
{count > 0 && <Badge className="absolute -top-1 -right-1 ...">{count > 9 ? '9+' : count}</Badge>}
```

- `count > 0 && …` draws nothing when there are no unread notifications.
- The button is `relative` and the badge is `absolute`, so the badge sits on the bell's corner.
- Over 9 shows `9+`, so the badge never grows wide.
- The icon-only button has an `aria-label` ("Notifications, 3 unread") for screen readers.

---

## Layer 6: live updates (`GET /api/notifications/stream`)

### Polling vs Server-Sent Events

Every other endpoint is **a question**: the browser asks, the server answers once, the connection closes. To hear
about new notifications that way you'd have to keep asking ("anything new?" every few seconds). That's **polling**.

The stream is **a phone call that stays open**. The browser calls once, the server keeps the line open, and says
something the moment it happens. That's **Server-Sent Events (SSE)**: one long response the server keeps adding to.
It's one-way (server → browser). WebSockets are the two-way version; we don't need them.

### What comes down the line

Plain text, a bit at a time:

```
retry: 5000
: connected

: ping                          ← every 25 seconds

event: notification             ← someone booked your ride
id: 3f2a…
data: {"id":"3f2a…","type":"BOOKING_RECEIVED","title":"New booking",…,"readAt":null}

event: evicted                  ← only if you open a 6th tab
```

| Line | Meaning |
| --- | --- |
| `retry: 5000` | "If the line drops, wait 5 s before calling back." |
| `: connected`, `: ping` | Lines starting with `:` are **comments**. The browser ignores them. The ping keeps proxies from hanging up on a quiet line. |
| `event: notification` | The message's **name**, so we know what kind it is. |
| `data: {...}` | The message: the same notification JSON as one row of the list. |
| empty line | End of one message. |

### `EventSource`: the browser's built-in SSE reader

```ts
export function openNotificationStream(): EventSource {
  return new EventSource('/api/notifications/stream')
}
```

We don't use `api()`/axios here: axios waits for the response to *finish*, and this one never does. `EventSource`
reads each message as it arrives, sends our cookies by itself (same origin, through the Vite proxy), and **calls back
on its own** after `retry` if the line drops. It still lives in `notificationsApi.ts`, because only api files write
`/api/...` URLs.

### The four server rules, and how the hook handles each

`hooks/useNotificationStream.ts` is called once in `NotificationsBell`. The bell is always on screen in the
dashboard, so that's one stream per tab, opened on mount and closed on unmount (logout, leaving the dashboard).

**1. "Nothing is replayed; fetch the list on connect."** The server forgets what it sent. Anything created while
we were disconnected never comes down the stream. So every time the line opens, we refresh:

```ts
const refresh = () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.notifications.all })
source.onopen = refresh
```

**2. A new notification arrives.** Same thing: refresh `['notifications']`, and the badge and list update.

```ts
source.addEventListener('notification', refresh)
```

We don't put the pushed notification into the cache by hand. Refetching is simpler, and the refetch goes through
`api()`, so Zod still checks it.

**3. "At most 5 streams per user: the oldest gets `event: evicted` and should not reconnect."** Every tab is one
stream. If the evicted tab reconnected, it would kick out another tab, which would reconnect and kick out another…
forever. So we close it and stop:

```ts
source.addEventListener('evicted', () => source?.close())
```

**4. "The stream ends when the access token expires."** This is the tricky one. What happens:

1. The access cookie expires, and the server ends the stream.
2. `EventSource` calls back by itself after 5 s, with the same expired cookie, so the server answers **401**.
3. On an error *response*, `EventSource` gives up for good. It only retries dropped lines, never refusals.

`onerror` runs in both cases, and `readyState` tells them apart:

```ts
source.onerror = () => {
  if (source?.readyState === EventSource.CLOSED) timer = setTimeout(reconnect, RECONNECT_DELAY)
}
```

| `readyState` | What happened | What we do |
| --- | --- | --- |
| `CONNECTING` | the line dropped (server restart, network blip) | nothing: `EventSource` retries itself |
| `CLOSED` | the server refused (401) | wait 5 s, refresh the session, open a new stream |

To refresh the session, we don't need anything new. **Any `api()` call already does it**: on a 401 it calls
`/api/auth/refresh` and retries. If even the refresh fails, it logs you out. So:

```ts
async function reconnect() {
  await getUnreadCount().catch(() => undefined) // fresh cookie (or logged out)
  if (!stopped) connect()
}
```

`.catch(() => undefined)` means "if this fails (say the server is down), carry on anyway". We'll just try again
5 s later.

### `useEffect` and cleaning up

```ts
useEffect(() => {
  connect()
  return () => {
    stopped = true
    clearTimeout(timer)
    source?.close()
  }
}, [queryClient])
```

`useEffect` runs code **after** the component appears on screen. The function it returns is the **cleanup**: React
calls it when the component goes away. Without it, a logged-out user would keep an open connection, or a
waiting `reconnect` would open a new stream after logout. `stopped` covers that last case: the `await` might
finish *after* cleanup has already run.

In development, React's StrictMode mounts every component twice on purpose (mount → cleanup → mount) to catch missing
cleanups. So in the Network tab you may see one stream cancelled right away and a second one stay open. That's normal.

### Seeing it work

DevTools → Network → filter `stream` → click the request → **EventStream** tab. Every message shows up live.
Book a seat on a ride from another browser, logged in as a rider, and watch the driver's bell go up without a refresh.

## Good to know

- **`link` is unused.** It stays in the schema (the server sends it). If the backend ever sends paths that match our
  routes, clicking could open them again.
