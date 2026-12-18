# Public endpoints for the Pool marketing site

**For:** the backend developer
**From:** the frontend (marketing site, `web/` in the Pool repo)
**Status:** the marketing site is built and uses mock data in exactly the shapes below. Each endpoint you ship
replaces one mock; nothing else on our side changes.

---

## Why these endpoints

Pool has a new public marketing site (Next.js, separate from the logged-in React app). It shows real data to
visitors who are **not logged in**: a ride search, popular route pages, live numbers, an FAQ and testimonials the
admin manages, and a contact form. Today every data endpoint returns `401 Authentication required`, so we need a
small set of public, read-mostly endpoints.

Nothing here changes existing endpoints. The logged-in app keeps working as it does today.

## Summary

| #   | Endpoint                                  | Priority | Size   | Admin endpoints too?   |
| --- | ----------------------------------------- | -------- | ------ | ---------------------- |
| 1   | `GET /api/public/rides/search`            | high     | medium | no                     |
| 2   | `GET /api/public/stats`                   | high     | small  | no                     |
| 3   | `GET /api/public/faqs`                    | high     | small  | yes (CRUD)             |
| 4   | `GET /api/public/routes` and `/{slug}`    | medium   | medium | yes (CRUD)             |
| 5   | `POST /api/public/contact`                | medium   | small  | yes (list + status)    |
| 6   | `GET /api/public/testimonials`            | low      | small  | yes (CRUD)             |

Suggested order: 3 → 2 → 1 → 4 → 5 → 6 (FAQ and stats are quick wins; search and routes share the same
matching logic).

---

## General rules (every public endpoint)

- **Prefix `/api/public/...`, no authentication.** One prefix makes it easy to see and audit what strangers can read.
- **Only public-safe fields.** Never a phone number, email, surname, vehicle plate, user id or booking detail. A
  driver appears only by **first name**.
- **Rate limit per IP**, stricter than logged-in endpoints (suggestion: 30 requests/minute for GETs, 5/hour for
  the contact form), answering `429` like today.
- **Same error shape as today:** `{ "error": "...", "message": "..." }`. We show `message` to the user as it is, so
  please make it a readable sentence.
- **Money as a decimal string** (`"150"`, `"150.50"`), dates as **ISO 8601 UTC** strings, like the existing API.
- **Plain arrays** where a list is short and not paginated (FAQs, routes, testimonials). Paginated admin lists use
  the existing `{ items, total, page, pageSize }` shape.
- **Caching:** the marketing site calls these from its **server** and caches the answers (about 15 minutes for
  content, 1 hour for stats), so traffic stays low. A `Cache-Control` header is welcome but not required.
- **CORS:** not needed. Calls come from the Next.js server, never from the visitor's browser.
- **Strict shapes:** our side checks every response with a schema. A field with a different type (for example a
  number instead of a string) shows an error page, so please keep the types exactly as listed. Extra fields are
  ignored.
- Please add every endpoint to Swagger (`/api-docs`) like the others.

---

## The public ride object

Endpoints 1 and 4 return rides in this shape. It is the existing `GET /api/rides/search` item **minus** private
fields, **plus** `driverFirstName`.

| Field              | Type   | Notes                                                                  |
| ------------------ | ------ | ---------------------------------------------------------------------- |
| `id`               | string |                                                                        |
| `departureTime`    | string | ISO date-time (UTC)                                                    |
| `originLabel`      | string | the ride's first stop                                                  |
| `destLabel`        | string | the ride's last stop                                                   |
| `fromStop`         | object | `{ position: number, label: string }`: where the searcher gets on     |
| `toStop`           | object | `{ position: number, label: string }`: where the searcher gets off    |
| `pickupDistanceKm` | number | distance from the searched start to `fromStop`                         |
| `dropDistanceKm`   | number | distance from `toStop` to the searched end                             |
| `unitPrice`        | string | per-seat price for `fromStop` → `toStop`, decimal as text              |
| `seatsFree`        | number | free seats on that stretch                                             |
| `driverFirstName`  | string | first name only (**new**)                                              |

Not needed (please leave out): stop `id`, `lat`, `lng`, `driverId`, vehicle details.

```json
{
  "id": "ride-id",
  "departureTime": "2026-12-20T02:00:00.000Z",
  "originLabel": "Ahmedabad",
  "destLabel": "Mumbai",
  "fromStop": { "position": 0, "label": "Ahmedabad" },
  "toStop": { "position": 1, "label": "Vadodara" },
  "pickupDistanceKm": 0.9,
  "dropDistanceKm": 2.1,
  "unitPrice": "300",
  "seatsFree": 2,
  "driverFirstName": "Ravi"
}
```

---

## 1. Public ride search (priority: high)

Like BlaBlaCar: a visitor picks two cities on the home page and sees a few matching rides. To book, they log in to
the app.

### `GET /api/public/rides/search`

| Query param         | Required | Type            | Notes                                         |
| ------------------- | -------- | --------------- | --------------------------------------------- |
| `originLat`         | yes      | number          |                                               |
| `originLng`         | yes      | number          |                                               |
| `destLat`           | yes      | number          |                                               |
| `destLng`           | yes      | number          |                                               |
| `earliestDeparture` | no       | ISO date-time   | start of the chosen day in IST, sent as UTC   |
| `latestDeparture`   | no       | ISO date-time   | end of the chosen day in IST, sent as UTC     |
| `seats`             | no       | integer 1-8     | default 1; the site offers 1-4                |

**What the site sends.** The visitor picks a city from a fixed list; we send that **city centre's coordinates**.
A chosen day "20 Dec" becomes `earliestDeparture=2026-12-19T18:30:00.000Z` and
`latestDeparture=2026-12-20T18:29:59.000Z`. Without a day, both are left out (= any upcoming ride).

**Behaviour.** The same matching as the logged-in search (stops near both points, radius widening, free seats per
stretch, not yet departed), except:

- at most **5** rides in `items`, nearest first, as today;
- **`total`**: how many rides matched in all, so we can say "Showing 5 of 23, log in to see all".

**Response `200`:**

```json
{ "total": 23, "items": [ /* up to 5 public ride objects */ ] }
```

**Errors:** `400` missing or invalid coordinates / dates / seats (with a clear `message`), `429` rate limit.

---

## 2. Live stats (priority: high, small)

A strip on the home page: "12,400 riders · 1,800 drivers · 3,100 rides shared · 48,000 km travelled together".

### `GET /api/public/stats`

```json
{ "riders": 12400, "drivers": 1800, "ridesCompleted": 3100, "seatsBooked": 7400, "kmShared": 48000 }
```

| Field            | Type   | Notes                                                                    |
| ---------------- | ------ | ------------------------------------------------------------------------ |
| `riders`         | number | active users with the rider role                                         |
| `drivers`        | number | users with at least one approved vehicle                                 |
| `ridesCompleted` | number | rides with status `COMPLETED`                                            |
| `seatsBooked`    | number | confirmed booked seats on completed rides                                |
| `kmShared`       | number | **optional**: sum of completed rides' route distance; omit if not easy   |

May be computed lazily and cached for an hour on your side. Exact numbers don't matter.

---

## 3. FAQ managed by the admin (priority: high)

The admin writes the FAQ in the admin panel; the marketing site shows it on `/faq`, `/drivers` and `/safety`.

### Data model

| Field       | Type    | Rules                                                         |
| ----------- | ------- | ------------------------------------------------------------- |
| `id`        | string  |                                                               |
| `question`  | string  | required, max 200                                             |
| `answer`    | string  | required, max 2000, plain text (line breaks kept)             |
| `category`  | enum    | `GENERAL`, `RIDERS`, `DRIVERS`, `PAYMENTS`, `SAFETY`          |
| `order`     | number  | sort order inside a category, lowest first                    |
| `published` | boolean | only published FAQs are public                                |
| `createdAt` | string  | ISO date-time                                                 |
| `updatedAt` | string  | ISO date-time                                                 |

### Public: `GET /api/public/faqs`

Every **published** FAQ as a plain array, sorted by category, then `order`. Optional `?category=DRIVERS`.

```json
[{ "id": "faq-1", "question": "How do I find a ride?", "answer": "...", "category": "RIDERS", "order": 1 }]
```

Public items need only `id`, `question`, `answer`, `category`, `order`.

### Admin (admin role only, like the other `/api/admin/*`)

| Method   | Path                   | Body → result                                                      |
| -------- | ---------------------- | ------------------------------------------------------------------ |
| `GET`    | `/api/admin/faqs`      | every FAQ, published or not, same sort; optional `?category=`      |
| `POST`   | `/api/admin/faqs`      | `{ question, answer, category, order?, published? }` → the new FAQ |
| `PATCH`  | `/api/admin/faqs/{id}` | any of those fields → the updated FAQ                              |
| `DELETE` | `/api/admin/faqs/{id}` | `204`                                                              |

- New FAQs default to `published: false` and `order` = last in their category.
- `400` invalid input (clear `message`), `404` unknown id.
- Audit log entries like other admin actions (nice to have).

---

## 4. Popular routes (priority: medium)

SEO pages such as `/routes/ahmedabad-to-vadodara`: "12 upcoming rides · From ₹150 a seat" and the next 5 rides.
The admin chooses which routes are featured.

### Data model

| Field       | Type    | Rules                                              |
| ----------- | ------- | -------------------------------------------------- |
| `id`        | string  |                                                    |
| `slug`      | string  | unique, lowercase, e.g. `ahmedabad-to-vadodara`    |
| `fromLabel` | string  | e.g. `Ahmedabad`                                   |
| `fromLat`   | number  |                                                    |
| `fromLng`   | number  |                                                    |
| `toLabel`   | string  | e.g. `Vadodara`                                    |
| `toLat`     | number  |                                                    |
| `toLng`     | number  |                                                    |
| `order`     | number  | display order                                      |
| `published` | boolean | only published routes are public                   |

### Public: `GET /api/public/routes`

Every published route, sorted by `order`, each with live numbers (same matching as endpoint 1, rides not yet
departed):

```json
[
  { "slug": "ahmedabad-to-vadodara", "fromLabel": "Ahmedabad", "toLabel": "Vadodara", "upcomingRides": 12, "lowestPrice": "150" },
  { "slug": "kochi-to-munnar", "fromLabel": "Kochi", "toLabel": "Munnar", "upcomingRides": 0, "lowestPrice": null }
]
```

| Field           | Type           | Notes                                              |
| --------------- | -------------- | -------------------------------------------------- |
| `upcomingRides` | number         | matching rides not yet departed                    |
| `lowestPrice`   | string \| null | lowest `unitPrice` among them; `null` when none    |

### Public: `GET /api/public/routes/{slug}`

The same fields as one list item, plus `rides`: the next **5** matching rides (public ride objects, soonest
first). `404` for an unknown or unpublished slug (we show our "not found" page).

```json
{
  "slug": "ahmedabad-to-vadodara",
  "fromLabel": "Ahmedabad",
  "toLabel": "Vadodara",
  "upcomingRides": 12,
  "lowestPrice": "150",
  "rides": [ /* up to 5 public ride objects */ ]
}
```

### Admin

`GET / POST / PATCH / DELETE /api/admin/routes[/{id}]`, same pattern as the FAQ admin endpoints (all data-model
fields). `409` when the slug is already used.

---

## 5. Contact form (priority: medium)

The `/contact` page. The admin reads the messages in the admin panel.

### Public: `POST /api/public/contact`

```json
{ "name": "Asha", "email": "asha@example.com", "phone": "+919800000000", "topic": "SUPPORT", "message": "..." }
```

| Field     | Rules (the site already checks the same, but please validate too)                  |
| --------- | ----------------------------------------------------------------------------------- |
| `name`    | required, trimmed, 1-100 characters                                                 |
| `email`   | required, valid email                                                               |
| `phone`   | **optional** (left out of the JSON when empty); `+` then 10-13 digits, no spaces    |
| `topic`   | `SUPPORT`, `DRIVER`, `PARTNERSHIP`, `OTHER`                                         |
| `message` | required, trimmed, 10-2000 characters                                               |

- `201` → `{ "id": "..." }`
- `400` with a clear `message` (we show it above the form), `429` rate limit (suggestion: 5 per hour per IP).
- Email to the support inbox on a new message: nice to have.

The request comes from our server (a Next.js Server Action), not the browser, so all requests share our server's
IP. **Please rate limit on the `X-Forwarded-For` header we send** (the visitor's IP), or tell us which header you
prefer.

### Admin

| Method  | Path                                | Notes                                                       |
| ------- | ----------------------------------- | ----------------------------------------------------------- |
| `GET`   | `/api/admin/contact-messages`       | paginated, newest first; filters `?status=NEW&topic=`       |
| `PATCH` | `/api/admin/contact-messages/{id}`  | `{ status }`: `NEW`, `IN_PROGRESS`, `DONE`                  |

Stored message: the fields above plus `id`, `status` (default `NEW`), `createdAt`.

---

## 6. Testimonials managed by the admin (priority: low)

Quotes from riders and drivers on the home page. If the list is empty, the section is hidden.

### Data model

| Field       | Type           | Rules                                         |
| ----------- | -------------- | --------------------------------------------- |
| `id`        | string         |                                               |
| `name`      | string         | shown as written, e.g. "Asha P.", max 60      |
| `role`      | enum           | `RIDER`, `DRIVER`                             |
| `city`      | string \| null | optional; send `null` when empty              |
| `quote`     | string         | required, max 300                             |
| `order`     | number         | display order                                 |
| `published` | boolean        |                                               |
| `createdAt` | string         | ISO date-time                                 |
| `updatedAt` | string         | ISO date-time                                 |

### Endpoints

- `GET /api/public/testimonials` → published ones sorted by `order`, as a plain array of
  `{ id, name, role, city, quote, order }`.
- `GET / POST / PATCH / DELETE /api/admin/testimonials[/{id}]`, as for the FAQ.

---

## Where the marketing site uses each endpoint

Until an endpoint exists, the site shows **mock data in exactly the shape above**.

| Page             | Section                                     | Endpoint                          | Today (mock)                       |
| ---------------- | ------------------------------------------- | --------------------------------- | ---------------------------------- |
| `/`              | Hero search box → `/rides`                  | 1. rides search                   | rides made up from the two cities  |
| `/`              | Popular routes ribbon (links)               | 4. `GET /routes`                  | 8 city pairs                       |
| `/`              | Live stats strip                            | 2. stats                          | made-up numbers                    |
| `/`              | Testimonials                                | 6. testimonials                   | 6 placeholder quotes               |
| `/rides`         | Search results (5 rides + "log in to book") | 1. rides search                   | as above                           |
| `/routes/{slug}` | Route page: numbers, next 5 rides, others   | 4. `GET /routes/{slug}` + list    | 8 routes, 1 of them with no rides  |
| `/faq`           | All questions by category                   | 3. FAQs                           | 13 FAQs                            |
| `/drivers`       | Driver questions                            | 3. FAQs (`DRIVERS`)               | 3 FAQs                             |
| `/safety`        | Safety questions                            | 3. FAQs (`SAFETY`)                | 2 FAQs                             |
| `/contact`       | Contact form                                | 5. contact                        | nothing is sent                    |
| `/sitemap.xml`   | Route pages listed for search engines       | 4. `GET /routes`                  | the 8 mock routes                  |

The **admin panel** (the separate React app) needs the matching `/api/admin/*` endpoints for FAQs (3), routes (4),
contact messages (5) and testimonials (6).

---

## Later (no need to build now)

- **Fare estimate** for a "how much can I earn as a driver" calculator:
  `GET /api/public/fare-estimate?originLat=…&originLng=…&destLat=…&destLng=…` → the per-seat fare range the server
  already enforces when a ride is posted.
- **Announcements / blog** managed by the admin, same pattern as the FAQ.

## Open questions

1. Is showing `driverFirstName` in public results acceptable?
2. Is 5 rides the right limit for public search and route pages?
3. Any concerns with exposing the stats numbers publicly?
4. How do riders pay drivers (in the app, or cash to the driver)? The FAQ needs a "How do I pay?" answer.
5. For the contact rate limit: is `X-Forwarded-For` fine, or do you prefer another header?
6. Expected timeline for each endpoint?
