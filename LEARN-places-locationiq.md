# Place search with LocationIQ (the `PlaceInput` box)

Our backend wants rides described with **numbers**: `originLat`, `originLng`, `destLat`, `destLng`, plus a name
(`originLabel`, `destLabel`). Nobody knows the latitude of "Kalupur Railway Station" by heart, so we let the user
**type a place name**, show suggestions, and turn the chosen one into those numbers.

LocationIQ (a free service built on OpenStreetMap) does the "name → numbers" part. It never talks to our backend:
it only helps fill in the form. The form then talks to our backend the usual way.

1. [The big picture](#1-the-big-picture)
2. [Where the key lives: `.env`, `env.d.ts`, `config/env.ts`](#2-where-the-key-lives)
3. [A new library: `package.json`](#3-a-new-library-packagejson)
4. [The shadcn pieces: `combobox.tsx`, `input-group.tsx`](#4-the-shadcn-pieces)
5. [What a suggestion looks like: `placesSchema.ts`](#5-what-a-suggestion-looks-like-placesschemats)
6. [Asking LocationIQ: `placesApi.ts`](#6-asking-locationiq-placesapits)
7. [When to ask: `usePlaceSuggestions.ts`](#7-when-to-ask-useplacesuggestionsts)
8. [The box on the screen: `PlaceInput.tsx`](#8-the-box-on-the-screen-placeinputtsx)
9. [Words you met in this step](#9-words-you-met-in-this-step)
10. [Try it yourself](#10-try-it-yourself)

---

## 1. The big picture

Follow one example from start to end: a driver types **"kalupur"** to choose where the ride starts.

```
User types "kalupur"
   │
   ▼
PlaceInput.tsx            ← the box on the screen (what the user sees)
   │  "the text changed to 'kalupur'"
   ▼
usePlaceSuggestions.ts    ← waits until typing stops, then asks for suggestions
   │
   ▼
placesApi.ts              ← sends the request to LocationIQ (over the internet)
   │
   ▼
placesSchema.ts           ← checks the answer and renames fields to our words
   │
   ▼
back up to PlaceInput     ← shows the list → user clicks one → the form gets { label, lat, lng }
```

Each file has **one job**, and the folder looks like every other module in the project:

```
src/features/shared/places/        "shared" = drivers (post a ride) AND riders (search) will use it
  api/placesSchema.ts              what the data looks like (Zod)
  api/placesApi.ts                 the request (the only file that knows LocationIQ's address)
  hooks/usePlaceSuggestions.ts     when to ask (TanStack Query)
  components/PlaceInput.tsx        what the user sees
```

### What we checked before writing any code

The project rule is: **look at a real response before writing a schema.** These are LocationIQ's real answers:

| What we tried                   | What LocationIQ sent                                 | What our code does                  |
| ------------------------------- | ---------------------------------------------------- | ----------------------------------- |
| A normal search ("kalupur")     | `200` + a list; `lat`/`lon` are **text** (`"23.02"`) | Zod turns them into numbers         |
| Nonsense ("zzqxqzzqx")          | **`404 {"error":"Unable to geocode"}`**              | Treat it as "no suggestions": `[]`  |
| A wrong key                     | `401 {"error":"Invalid key"}`                        | Show LocationIQ's own message       |
| Calling it from a browser       | `Access-Control-Allow-Origin: *`                     | Allowed, but only **without cookies** |

The 404 one is a surprise: "nothing found" comes back as an **error**, not an empty list. We'd never have guessed
that from the docs alone. That's why we check real responses.

---

## 2. Where the key lives

LocationIQ needs to know who is asking, so every request carries your **key** (also called an access token).

### `.env` (not in git)

A private settings file on your computer:

```
VITE_LOCATIONIQ_KEY=pk.xxxx
```

Git ignores `.env`, so the key is never committed.

### `src/env.d.ts`: telling TypeScript the setting exists

```ts
readonly VITE_LOCATIONIQ_KEY?: string
```

- Without this line TypeScript complains: _"I don't know any VITE_LOCATIONIQ_KEY"_.
- `?` = "it may be missing", so TypeScript makes us handle that case.

### `src/config/env.ts`: the ONE place the app reads settings

```ts
// LocationIQ access token for place search. Public by nature: restrict it to our sites in its dashboard.
locationIqKey: import.meta.env.VITE_LOCATIONIQ_KEY ?? '',
```

- `import.meta.env.VITE_…` is how Vite hands `.env` values to your code.
- `?? ''` = "if it's missing, use an empty text" (the app doesn't crash; LocationIQ just answers "Invalid key").
- Everyone else writes `env.locationIqKey`. If the name ever changes, we change one file.

**Why "public by nature"?** Every `VITE_…` value is copied into the JavaScript that the browser downloads, so anyone
can find it with DevTools. For a key like this that's normal. It's protected by **restricting** it to your website
in LocationIQ's dashboard, not by hiding it.

---

## 3. A new library: `package.json`

```json
"@base-ui/react": "^1.9.0",
```

**Base UI** is a library of ready-made, accessible building blocks (keyboard support, screen readers…). shadcn's
Combobox is built on it, so `npx shadcn@latest add combobox` installed it.

`package-lock.json` changed too. It records the **exact** version installed, so every computer gets the same one.
It's written automatically; never edit it by hand.

---

## 4. The shadcn pieces

`src/components/ui/combobox.tsx` and `src/components/ui/input-group.tsx` were **generated** by the shadcn CLI. We
use them; we don't edit them.

- A **combobox** = an input + a list of choices that opens under it (like Google's search box with suggestions).
- An **input group** = a box that holds an input plus small buttons inside it (like the ✕ that clears it).

| Piece             | What it is                                                                                    |
| ----------------- | --------------------------------------------------------------------------------------------- |
| `Combobox`        | The "brain": remembers what's picked, opens/closes the list, handles ↑ ↓ Enter Esc            |
| `ComboboxInput`   | The text box you type in                                                                      |
| `ComboboxContent` | The floating panel under the input                                                            |
| `ComboboxList`    | The list inside the panel                                                                     |
| `ComboboxItem`    | One clickable suggestion                                                                      |
| `ComboboxEmpty`   | The message shown when the list is empty ("Searching…", "No places found.")                   |

You'll see `import { cn } from "cn"` at the top. Not a typo: `cn` is a small npm package made by shadcn that
combines CSS class names. Every shadcn file in this project uses it.

---

## 5. What a suggestion looks like: `placesSchema.ts`

One real suggestion from LocationIQ (shortened):

```json
{
  "place_id": "323602517254",
  "display_place": "Kalupur Railway Station",
  "display_address": "Sarangpur, Maninagar Taluka, Gujarat, 380021, India",
  "lat": "23.0246913",
  "lon": "72.6031447",
  "osm_id": "…", "boundingbox": ["…"], "class": "railway", "…": "many more fields we don't need"
}
```

The schema:

```ts
export const placeSchema = z
  .object({
    place_id: z.string(),
    display_place: z.string(),
    display_address: z.string(),
    lat: z.coerce.number(),
    lon: z.coerce.number(),
  })
  .transform((place) => ({
    id: place.place_id,
    label: place.display_place,
    address: place.display_address,
    lat: place.lat,
    lng: place.lon,
  }))
export type Place = z.infer<typeof placeSchema>
```

It does **three jobs**:

1. **Check**: `z.object({...})` says "every suggestion must have these 5 fields". If LocationIQ ever changes its
   answer, we find out at once instead of chasing strange bugs. Fields we didn't list (`osm_id`, `boundingbox`…)
   are simply dropped.
2. **Convert**: `lat` arrives as **text** (`"23.0246913"`), our backend wants a **number**.
   `z.coerce.number()` = "turn it into a number".
3. **Rename**: `.transform(...)` turns LocationIQ's names into _ours_:
   - `display_place` → `label` (the backend calls it `originLabel` / `destLabel`)
   - `lon` → `lng` (the backend calls it `originLng` / `destLng`)

   This is the **only** place in the app that knows LocationIQ's odd names.

`type Place = z.infer<typeof placeSchema>` builds the TypeScript type from the schema, **after** the rename:

```ts
{ id: string; label: string; address: string; lat: number; lng: number }
```

So we never write the same shape twice by hand.

`locationIqErrorSchema` at the bottom describes LocationIQ's error answer, `{ "error": "Invalid key" }`, so we can
show its message (see the next file).

---

## 6. Asking LocationIQ: `placesApi.ts`

The only file that knows LocationIQ's web address.

```ts
export async function searchPlaces(text: string, signal?: AbortSignal): Promise<Place[]> {
  try {
    const { data } = await axios.get('https://api.locationiq.com/v1/autocomplete', {
      params: { key: env.locationIqKey, q: text, countrycodes: 'in', limit: 5, dedupe: 1 },
      signal,
    })
    return placesSchema.parse(data)
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      if (error.response.status === 404) return []
      const body = locationIqErrorSchema.safeParse(error.response.data)
      if (body.success) throw new Error(body.data.error)
    }
    throw error
  }
}
```

Line by line:

- `async` / `await`: asking the internet takes time. `await` = "wait here for the answer, then continue".
- `Promise<Place[]>`: "this function will _later_ give back a list of places".
- `axios.get(url, { params })`: axios builds the full address for us:
  `…/autocomplete?key=pk…&q=kalupur&countrycodes=in&limit=5&dedupe=1`
  - `countrycodes: 'in'`: only places in India
  - `limit: 5`: at most 5 suggestions
  - `dedupe: 1`: no repeated places
- `signal`: lets us **cancel** a request nobody needs anymore (see [AbortSignal](#9-words-you-met-in-this-step)).
- `placesSchema.parse(data)`: run the schema from section 5 on the whole list, and get clean `Place` objects back.

### Why plain `axios`, not our usual `api()`?

`api()` is built for **our own backend**, and two of its habits would break LocationIQ:

1. **It sends our login cookies.** LocationIQ answers `Access-Control-Allow-Origin: *` ("anyone may call me"), and
   browsers **block** requests that carry cookies to a site that answers `*`.
2. **On a 401 it refreshes our login.** For LocationIQ, 401 means "wrong key", not "your login expired". Our
   login code would get confused.

### The `catch` part: when something goes wrong

```ts
if (error.response.status === 404) return []
```

LocationIQ answers **404 "Unable to geocode"** when nothing matches. For us that's not an error, just "no
suggestions", so we give back an empty list.

```ts
const body = locationIqErrorSchema.safeParse(error.response.data)
if (body.success) throw new Error(body.data.error)
```

Any other problem (for example 401 "Invalid key"): pass on **LocationIQ's own words**, following our rule
"show the server's own message, don't invent one".

`throw error` at the end: a problem we don't recognise (for example, no internet) is passed on unchanged.

---

## 7. When to ask: `usePlaceSuggestions.ts`

A **hook** is a function whose name starts with `use`. Components call hooks to get data or behaviour. This one
decides **when** to call `searchPlaces`.

```ts
export const MIN_SEARCH_LENGTH = 3

export function usePlaceSuggestions(text: string) {
  const query = useDebouncedValue(text.trim())

  return useQuery({
    queryKey: ['places', query],
    queryFn: ({ signal }) => searchPlaces(query, signal),
    enabled: query.length >= MIN_SEARCH_LENGTH,
    placeholderData: keepPreviousData,
    staleTime: Infinity,
  })
}
```

- **`text.trim()`** removes spaces at both ends, so `"kalupur "` and `"kalupur"` are the same search.
- **`useDebouncedValue(...)`** (your existing hook): typing `k-a-l-u-p-u-r` quickly does **not** send 7 requests.
  It waits until typing has stopped for 0.4 s, then gives `"kalupur"` once. That keeps us inside LocationIQ's free
  limit (2 requests per second).
- **`useQuery`** (TanStack Query) handles loading, errors and remembering results for us:
  - `queryKey: ['places', query]`: the **name** of this data. Each text gets its own name, so each result is
    remembered separately.
  - `queryFn`: the function that actually fetches. TanStack hands us the `signal` for cancelling.
  - `enabled: query.length >= 3`: **don't search** before 3 letters. "ka" would match half of India.
  - `placeholderData: keepPreviousData`: while "kalupur" loads, keep showing the "kalu" results (no empty flash).
  - `staleTime: Infinity`: **places don't move**, so a result never gets old. Typing "kalupur" again later uses
    the remembered answer, with no new request.

It **returns** everything the component needs: `data` (the places), `isFetching` (loading right now?), `isError`
and `error`.

`MIN_SEARCH_LENGTH` is exported because `PlaceInput` uses the same number in its message.

---

## 8. The box on the screen: `PlaceInput.tsx`

What the user sees. Any form can use it like this:

```tsx
<PlaceInput value={from} onChange={setFrom} placeholder="Where from?" />
```

### Props: what the parent form gives it

```ts
type PlaceInputProps = Readonly<{
  id?: string
  value: Place | null
  onChange: (place: Place | null) => void
  placeholder?: string
}>
```

- `value`: the place picked right now, or `null` if none yet.
- `onChange`: the function to call when the user picks (or clears) a place.
- `Readonly<…>`: a project rule; a component must never change its own props.

This is the standard React pattern called a **controlled component**: the **parent form owns the value**, and
`PlaceInput` only reports changes. That's how the form can later send `from.lat`, `from.lng`, `from.label` to the
backend.

### Its own memory: what's typed

```ts
const [text, setText] = useState('')
```

`useState` gives a component **memory**. `text` is what's in the box now; calling `setText` changes it and React
draws the component again. Two different things:

- `text` = what you **typed** ("kalup")
- `value` = what you **picked** (the full Kalupur `Place`, with numbers)

### Getting the suggestions

```ts
const { data: places = [], isFetching, isError, error } = usePlaceSuggestions(text)
```

Calls the hook from section 7. `data: places = []` = "call it `places`, and use an empty list until data arrives".

### Which message to show when the list is empty

```ts
let emptyMessage = 'No places found.'
if (text.trim().length < MIN_SEARCH_LENGTH) emptyMessage = `Type at least ${MIN_SEARCH_LENGTH} letters.`
else if (isError) emptyMessage = error.message
else if (isFetching) emptyMessage = 'Searching…'
```

Read it top to bottom; the first true check wins. The user always knows what's going on.

### Wiring the Combobox

```tsx
<Combobox
  items={places}
  value={value}
  onValueChange={onChange}
  // Picking a suggestion fills the input with its name: that's not a new search.
  onInputValueChange={(next, { reason }) => {
    if (reason !== 'item-press') setText(next)
  }}
  itemToStringLabel={(place: Place) => place.label}
  isItemEqualToValue={(place: Place, selected: Place) => place.id === selected.id}
  filter={null}
>
```

| Prop                  | Plain meaning                                                                                                                                                                        |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `items={places}`      | "These are the suggestions to show."                                                                                                                                                 |
| `value` / `onValueChange` | "This is what's picked. When the user picks something else, tell the parent."                                                                                                    |
| `onInputValueChange`  | "The text changed", plus **why**. Clicking a suggestion fills the box with "Kalupur Railway Station" (reason `'item-press'`). That isn't new typing, so we **don't** search again. |
| `itemToStringLabel`   | "Show `place.label` in the box." A `Place` is an object; the Combobox needs to know which text to display.                                                                        |
| `isItemEqualToValue`  | "Two places are the same if their `id`s match." Needed to know which suggestion is the picked one (to show the ✓).                                                                  |
| `filter={null}`       | "Don't filter the list yourself." LocationIQ already picked the best matches; the Combobox's own filter could hide good ones.                                                       |

### What's drawn

```tsx
<ComboboxInput id={id} placeholder={placeholder} showTrigger={false} showClear={value !== null} />
<ComboboxContent>
  <ComboboxEmpty>{emptyMessage}</ComboboxEmpty>
  <ComboboxList>
    {(place: Place) => (
      <ComboboxItem key={place.id} value={place}>
        <TwoLines main={place.label} sub={place.address} />
      </ComboboxItem>
    )}
  </ComboboxList>
</ComboboxContent>
```

- `showTrigger={false}`: no ▼ arrow. It's a search box, not a fixed list.
- `showClear={value !== null}`: the ✕ appears only once something is picked.
- `ComboboxList` takes a **function**: "for each place, draw this".
- `key={place.id}`: React needs a stable, unique `key` for each row in a list, to know which row is which when the
  list changes.
- `TwoLines` (our own component from `components/page.tsx`): the name in bold, the address small and grey under it.

### What the user experiences

1. Clicks the box: "Type at least 3 letters."
2. Types "kal": "Searching…"
3. Suggestions appear: **Kalupur Railway Station** / _Sarangpur, Gujarat…_
4. Clicks one: the box shows its name, the ✕ appears, and the form receives:

```ts
{ id: '323602517254', label: 'Kalupur Railway Station', address: '…', lat: 23.0246913, lng: 72.6031447 }
```

That's exactly what `POST /api/rides` needs (`originLabel`, `originLat`, `originLng`).

---

## 9. Words you met in this step

| Word                       | Plain meaning                                                                                                                                    |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Geocoding**              | Turning a place name into map numbers (latitude, longitude).                                                                                     |
| **Latitude / longitude**   | How far north (`lat`) and east (`lng`) a point is. Ahmedabad ≈ 23.0 N, 72.6 E.                                                                   |
| **API key / access token** | A password-like text that tells a service who's calling.                                                                                         |
| **CORS**                   | The browser's rule about which websites may call which servers. `*` = anyone, but without cookies.                                               |
| **Debounce**               | Wait until something stops changing before acting (until typing pauses).                                                                         |
| **AbortSignal**            | A "cancel button" you pass to a request. TanStack Query presses it when the answer isn't needed anymore (you kept typing, or left the page).     |
| **Controlled component**   | A component whose value is owned by its parent (`value` + `onChange` props).                                                                     |
| **Hook**                   | A `use…` function that gives a component memory, data or behaviour.                                                                              |
| **`z.coerce`**             | Zod: "convert first, then check" (text `"23.02"` → number `23.02`).                                                                              |
| **`.transform`**           | Zod: "after checking, reshape the data" (rename fields).                                                                                         |
| **`parse` vs `safeParse`** | `parse` throws an error if the data is wrong; `safeParse` returns `{ success, data }` so you decide. We use `safeParse` for the error body.      |

---

## 10. Try it yourself

1. **See the raw answer.** Paste this in the browser address bar (use your key from `.env`):
   `https://api.locationiq.com/v1/autocomplete?key=YOUR_KEY&q=iscon&countrycodes=in&limit=3`
   Compare it with the schema in section 5. Which fields do we keep?
2. **See the 404.** Change `q=iscon` to `q=zzqxqzzqx`. You'll get `{"error":"Unable to geocode"}`.
   Find the line in `placesApi.ts` that turns this into an empty list.
3. **Watch the cache** (once `PlaceInput` is on a page). Open the TanStack Query Devtools (the flower icon, bottom
   right). Type "kalupur", and a query named `["places","kalupur"]` appears. Clear the box and type "kalupur" again:
   no new request is sent, because of `staleTime: Infinity`.
4. **Watch debounce + cancel.** Open DevTools → Network, filter by `autocomplete`, and type quickly. You'll see far
   fewer requests than letters typed.
5. **Break it on purpose.** In `.env`, change one letter of the key and restart `npm run dev`. The suggestions
   panel shows **"Invalid key"**, LocationIQ's own words. (Put the key back afterwards!)
