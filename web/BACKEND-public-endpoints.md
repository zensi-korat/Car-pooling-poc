# Backend request: public endpoints for the Pool marketing site

We are building a public marketing site for Pool (Next.js, separate from the logged-in React app). It needs some
data from the backend **without a login**. Today every data endpoint returns `401 Authentication required`, so this
document lists the new endpoints we would like, in priority order.

Nothing here changes the existing endpoints. The logged-in app keeps working as it does today.

## General rules (for every public endpoint)

- **Path prefix `/api/public/...`**, no authentication. One prefix makes it easy to see (and audit) what strangers
  can read.
- **Only public-safe fields.** Never driver phone, email, surname, vehicle plate, user ids or booking details.
- **Rate limit per IP**, stricter than the logged-in endpoints (suggestion: 30 requests a minute), with the usual
  `429`.
- **Same error shape as today:** `{ "error": "...", "message": "..." }`. We show `message` to the user as it is.
- **Same list shape as today** where a list is paginated: `{ items, total, page, pageSize }`.
- **Caching:** the marketing site calls these from its server and caches the answers (minutes to an hour), so the
  traffic reaching the backend stays low. A `Cache-Control` header is welcome but not required.
- **CORS:** not needed. Calls come from the Next.js server, not from the visitor's browser.
- Please add them to Swagger (`/api-docs`) like the others.

---

## 1. Public ride search (priority: high)

The main feature, like BlaBlaCar: a visitor searches a route on the home page and sees a few matching rides.
To book, they are sent to the app to log in.

### `GET /api/public/rides/search`

**Query:** the same as `GET /api/rides/search` today:

| Param               | Required | Notes                                     |
| ------------------- | -------- | ----------------------------------------- |
| `originLat`         | yes      |                                           |
| `originLng`         | yes      |                                           |
| `destLat`           | yes      |                                           |
| `destLng`           | yes      |                                           |
| `earliestDeparture` | no       | ISO date-time                             |
| `latestDeparture`   | no       | ISO date-time                             |
| `seats`             | no       | 1-8, default 1                            |

**Behaviour:** the same matching as the logged-in search (stops, radius widening, free seats per stretch), but:

- returns **at most 5 rides** (nearest first, as today);
- also returns **`total`**: how many rides matched in all, so we can say "5 of 23 rides, log in to see all".

**Response:**

```json
{
  "total": 23,
  "items": [
    {
      "id": "ride-id",
      "departureTime": "2026-12-20T04:00:00.000Z",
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
  ]
}
```

- `driverFirstName` is new (first name only). If that is a problem, leave it out and we will show "Driver".
- Stop `id`, `lat`, `lng` and `driverId` are not needed here.

---

## 2. Live stats (priority: high, small)

A strip on the home page: "12,400 riders · 3,100 rides shared · 48,000 km travelled".

### `GET /api/public/stats`

```json
{
  "riders": 12400,
  "drivers": 1800,
  "ridesCompleted": 3100,
  "seatsBooked": 7400,
  "kmShared": 48000
}
```

- Counts of active users and `COMPLETED` rides / confirmed bookings on completed rides.
- `kmShared` can be the sum of completed rides' route distance; drop it if it is not easy to compute.
- Can be computed lazily and cached on the backend for an hour. Exact numbers are not important.

---

## 3. FAQ managed by the admin (priority: high)

The admin writes the FAQ in the admin panel; the marketing site shows it.

### Data

| Field       | Type    | Notes                                                    |
| ----------- | ------- | -------------------------------------------------------- |
| `id`        | string  |                                                          |
| `question`  | string  | required, max 200                                        |
| `answer`    | string  | required, max 2000, plain text (line breaks kept)        |
| `category`  | enum    | `GENERAL`, `RIDERS`, `DRIVERS`, `PAYMENTS`, `SAFETY`     |
| `order`     | number  | sort order inside a category, lowest first               |
| `published` | boolean | unpublished ones are hidden from the public endpoint     |
| `createdAt` | string  | ISO date-time                                            |
| `updatedAt` | string  | ISO date-time                                            |

### Public

`GET /api/public/faqs?category=DRIVERS` → every **published** FAQ (a plain array, not paginated), sorted by
category, then `order`. `category` is optional.

```json
[{ "id": "faq-id", "question": "How do I pay?", "answer": "...", "category": "PAYMENTS", "order": 1 }]
```

### Admin (admin only, like the other `/api/admin/*` endpoints)

| Method   | Path                   | Body / result                                                      |
| -------- | ---------------------- | ------------------------------------------------------------------ |
| `GET`    | `/api/admin/faqs`      | every FAQ, published or not, same sort; optional `?category=`      |
| `POST`   | `/api/admin/faqs`      | `{ question, answer, category, order?, published? }` → the new FAQ |
| `PATCH`  | `/api/admin/faqs/{id}` | any of the fields above → the updated FAQ                          |
| `DELETE` | `/api/admin/faqs/{id}` | `204`                                                              |

- `400` with a clear `message` on invalid input, `404` for an unknown id.
- New FAQs default to `published: false` and `order` = last in their category.
- Changes recorded in the audit log like other admin actions (nice to have).

---

## 4. Popular routes (priority: medium)

SEO pages like `/routes/ahmedabad-to-vadodara`: "Rides from ₹150, ~2 h, 12 rides this week" plus a few upcoming
rides. The admin chooses which routes are featured (simpler and more reliable than guessing from free-text place
labels).

### Data

| Field       | Type    | Notes                                        |
| ----------- | ------- | -------------------------------------------- |
| `id`        | string  |                                              |
| `slug`      | string  | unique, e.g. `ahmedabad-to-vadodara`         |
| `fromLabel` | string  | e.g. `Ahmedabad`                             |
| `fromLat`   | number  |                                              |
| `fromLng`   | number  |                                              |
| `toLabel`   | string  |                                              |
| `toLat`     | number  |                                              |
| `toLng`     | number  |                                              |
| `order`     | number  | display order                                |
| `published` | boolean |                                              |

### Public

`GET /api/public/routes` → every published route, sorted by `order`, each with live numbers:

```json
[
  {
    "slug": "ahmedabad-to-vadodara",
    "fromLabel": "Ahmedabad",
    "toLabel": "Vadodara",
    "upcomingRides": 12,
    "lowestPrice": "150"
  }
]
```

`GET /api/public/routes/{slug}` → one published route, the numbers above, and its next 5 rides in the same item
shape as the public search (section 1). `404` for an unknown or unpublished slug.

`upcomingRides` and `lowestPrice` come from the same matching as the search (rides with stops near both places,
not yet departed). `lowestPrice` is `null` when there are no rides.

### Admin

`GET / POST / PATCH / DELETE /api/admin/routes[/{id}]`, the same pattern as the FAQ admin endpoints. `409` when
the slug is already used.

---

## 5. Contact form (priority: medium)

A `/contact` page on the marketing site; the admin reads the messages in the admin panel.

### Public

`POST /api/public/contact`

```json
{ "name": "Asha", "email": "asha@example.com", "phone": "+919800000000", "topic": "SUPPORT", "message": "..." }
```

- `name` required (max 100), `email` required (valid email), `phone` optional, `message` required (10-2000).
- `topic`: `SUPPORT`, `DRIVER`, `PARTNERSHIP`, `OTHER`.
- `201` → `{ "id": "..." }`. `400` with a clear `message`. Strict rate limit (suggestion: 5 per hour per IP)
  against spam.

### Admin

| Method  | Path                                    | Notes                                                       |
| ------- | --------------------------------------- | ----------------------------------------------------------- |
| `GET`   | `/api/admin/contact-messages`           | paginated, newest first; filters `?status=NEW&topic=`       |
| `PATCH` | `/api/admin/contact-messages/{id}`      | `{ status }`, where status is `NEW`, `IN_PROGRESS`, `DONE`  |

Email to the support inbox on a new message: nice to have.

---

## 6. Testimonials managed by the admin (priority: low)

Quotes from riders and drivers on the home page. Same pattern as the FAQ.

### Data

`id`, `name` (shown as written, e.g. "Asha P."), `role` (`RIDER` or `DRIVER`), `city` (optional), `quote` (max
300), `order`, `published`, `createdAt`, `updatedAt`.

### Endpoints

- `GET /api/public/testimonials` → published ones, sorted by `order` (plain array).
- `GET / POST / PATCH / DELETE /api/admin/testimonials[/{id}]`, as for the FAQ.

---

## Later (no need to build now)

- **Fare estimate** for a "how much can I earn as a driver" calculator: `GET /api/public/fare-estimate?originLat=…`
  → the per-seat fare range the server already enforces when a ride is posted.
- **Announcements / blog** managed by the admin, same pattern as the FAQ.

## Open questions

1. Is showing `driverFirstName` in public search acceptable?
2. Is 5 rides the right limit for public search, or would you prefer fewer?
3. Any concerns with exposing the stats numbers publicly?
4. Expected timeline? We will build the marketing pages that need no data first (layout, home, how it works),
   then the ones above in order: search and stats, FAQ, popular routes, contact, testimonials.
