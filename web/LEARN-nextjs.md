# Learning Next.js by building Pool's marketing site

A learning journal: every step built one part of the site and taught a set of Next.js ideas. Read Part 0 first,
then the steps in order. Each step describes the code **as it was written then**; when a later step moved or
renamed something, that step says so (the final file map is at the end).
Read the matching chapters of the official course alongside: https://nextjs.org/learn/dashboard-app

| Step | What we built | Main Next.js ideas |
| --- | --- | --- |
| 1 | the project | `app/` router, layouts, Server Components, `next/font` |
| 2 | header and footer | shared layout, `<Link>` vs `<a>`, env variables, `'use cache'` |
| 3, 3b, 3c | home page and animations | content as data, client islands (GSAP, Lenis), `motion-safe` |
| 4, 4b | FAQ page, project structure | a new route, async server components, Zod, tests, JSON-LD |
| 5, 5b | "For drivers" page | reuse, composing features in `app/`, `usePathname` |
| 6 | design pass, mobile menu | client state in a `Sheet`, overriding shadcn classes |
| 7 | popular route pages | dynamic routes, `generateStaticParams`, `generateMetadata`, `notFound`, Suspense |
| 8 | public ride search | `next/form`, `searchParams`, URL as state |
| 9 | stats and testimonials | more server data, hiding empty sections |
| 10 | Safety and Contact pages | **Server Actions**, `useActionState`, server-side Zod |
| 11 | SEO and safety net | `sitemap.ts`, `robots.ts`, `opengraph-image`, `metadataBase`, `error.tsx` |
| After | what's left for you | real endpoints, photos and parallax, deploying |

This project uses **Next.js 16.5**. It is newer than most tutorials, so when something looks different, the
docs bundled at `node_modules/next/dist/docs/` match the installed version exactly.

---

## Part 0: Next.js for React developers (read this first)

You already know React from the Vite app. This part explains what Next.js adds, and where it behaves
differently. Every later step points back to an idea from here.

### 1. React is a library, Next.js is a framework

- **React** only knows how to turn components into UI and update it when state changes. Everything else you
  picked yourself in the Vite app: React Router for pages, TanStack Query for data, Vite to build.
- **Next.js** is React **plus** the decisions around it: a router, a server that renders pages, data fetching,
  image and font optimisation, SEO tags, and the build. You write React components; Next.js decides when and where
  they run.

### 2. The biggest difference: where your code runs

**Vite app (a "single-page app", SPA):**

```
Browser asks for /rider/search
  → server sends index.html with an empty <div id="root"></div> + a big JS file
  → the browser downloads and runs the JS
  → React builds the page in the browser, then fetches data (spinner…)
  → finally the user (and Google) sees content
```

**Next.js site:**

```
At build time (npm run build), on our machine:
  → Next.js runs the components and saves the finished HTML (.next/server/app/faq.html)
Browser asks for /faq
  → gets that HTML straight away: the text is already there
  → then a small amount of JS "hydrates" only the interactive parts (accordion, scroll header)
```

Why it matters for a marketing site:

| | Vite SPA | Next.js |
| --- | --- | --- |
| First thing the visitor sees | blank page until JS runs | the real page, immediately |
| What Google reads | an empty `<div>` (it must run JS to see more) | complete HTML |
| JavaScript sent to the browser | the whole app | only the interactive pieces |
| Needs a server? | no, just static files | static pages: no; dynamic pages: yes (Node.js) |
| Best for | logged-in dashboards (the admin app) | public pages that must load fast and rank on Google |

That's why we keep the admin app in Vite and build the marketing site in Next.js.

### 3. Four ways a page can be rendered

| Name | When the HTML is made | Symbol in `npm run build` | Example |
| --- | --- | --- | --- |
| **Static** (SSG) | once, at build time | `○` | our home page, FAQ |
| **Static + revalidate** (ISR) | at build, then rebuilt in the background every N minutes | `○` with a time in "Revalidate" | our pages (15m, because of the cached year) |
| **Dynamic** (SSR) | on every request, on the server | `ƒ` | a page that reads cookies or the search query |
| **Client-side** (CSR) | in the browser, after JS runs | (not a route type) | the Vite app; inside Next.js: a `'use client'` component's state |

Next.js picks automatically: a page is static unless it reads something that differs per request (cookies,
headers, `searchParams`). With `cacheComponents: true` (Next 16) it tells you when you must choose.

### 4. Server Components vs Client Components

In the Vite app every component runs in the browser. In Next.js, **every component is a Server Component unless
its file starts with `'use client'`**.

| | Server Component (default) | Client Component (`'use client'`) |
| --- | --- | --- |
| Runs | on the server / at build | on the server for the first HTML, then **in the browser** |
| Can be `async` and `await` data | ✅ `const faqs = await getFaqs()` | ❌ (use TanStack Query, like the Vite app) |
| `useState`, `useEffect`, `useRef` | ❌ | ✅ |
| `onClick`, scroll listeners, `window` | ❌ | ✅ |
| Can read secrets (`process.env.API_KEY`) | ✅ never sent to the browser | ❌ only `NEXT_PUBLIC_*` |
| Sends JS to the browser | ❌ none | ✅ its code + what it imports |

The rule: **start as a Server Component; add `'use client'` only on the small piece that needs the browser**, and
pass server-rendered content into it as `children`. In this project: `motion.tsx` (animations, scroll header) and
shadcn's `accordion.tsx` are client; everything else is server.

### 5. Routing: folders instead of `<Route>`

| React Router (Vite app) | Next.js App Router |
| --- | --- |
| `<Route path="/faq" element={<FaqPage />} />` | the file `src/app/faq/page.tsx` |
| `ROUTES` object + `AppRoutes.tsx` | the folder tree **is** the route list |
| layout component + `<Outlet />` | `layout.tsx` + `{children}` |
| `<Link to="/faq">` (react-router) | `<Link href="/faq">` (`next/link`) |
| `useNavigate()` | `useRouter()` from `next/navigation` (client only) |
| `useParams()` | the `params` prop of a page (`/blog/[slug]/page.tsx`) |
| `useSearchParams()` | the `searchParams` prop of a page (or the hook, in client components) |
| a `path="*"` route | `not-found.tsx` |
| `React.lazy()` to split code | automatic: each route is its own bundle |

### 6. Special file names

Next.js gives meaning to certain file names inside `app/`. Any other file there is just a normal module.

| File | What it does | Used yet? |
| --- | --- | --- |
| `page.tsx` | makes the folder a public URL | ✅ every page |
| `layout.tsx` | wraps the pages below it, stays mounted while you navigate | ✅ root layout |
| `not-found.tsx` | the 404 page | ✅ |
| `icon.svg`, `apple-icon.tsx` | favicon and iPhone icon, `<link>` tags added for you | ✅ |
| `loading.tsx` | a loading screen for a whole route | not needed: we use `<Suspense>` around the part that waits (steps 7, 8) |
| `error.tsx` | shown when a page throws | ✅ step 11 |
| `route.ts` | an API endpoint (GET/POST handler), like a tiny Express route | not needed: the contact form uses a Server Action (step 10) |
| `sitemap.ts`, `robots.ts`, `opengraph-image.tsx` | SEO files generated by code | ✅ step 11 |

### 7. Data: `await` in the component vs `useQuery`

Vite app (browser):

```tsx
const { data, isLoading } = useQuery({ queryKey: QUERY_KEYS.faqs, queryFn: fetchFaqs })
if (isLoading) return <Skeleton />
```

Next.js (Server Component):

```tsx
export default async function FaqPage() {
  const faqs = await getFaqs()   // runs at build (or on the server); the HTML already contains the result
  return …
}
```

No loading state, no `useEffect`, no query key: the visitor never waits for this data, because it was fetched
before the HTML was made. TanStack Query is still the right tool **inside client components** for data that
changes while the user is on the page.

### 8. SEO tags: `metadata` instead of `document.title`

In a SPA the `<title>` is set by JS after the page loads. In Next.js, a page exports an object and Next.js writes
the tags into the HTML:

```tsx
export const metadata: Metadata = { title: 'FAQ', description: '…' }
```

### 9. Env variables

| | Vite | Next.js |
| --- | --- | --- |
| Visible in the browser | `VITE_*` | `NEXT_PUBLIC_*` |
| Read with | `import.meta.env.VITE_X` | `process.env.NEXT_PUBLIC_X` |
| Server-only secrets | (no server: none) | any variable without the prefix |
| When the value is fixed | at build | `NEXT_PUBLIC_*`: at build; others: when the server reads them |

### 10. Building and running

| | Vite | Next.js |
| --- | --- | --- |
| Dev | `npm run dev` → port 5173 | `npm run dev` → port 3000 |
| Build output | `dist/`: plain files, any static host | `.next/`: static pages **and** a Node.js server for dynamic ones |
| Run the build | any file server | `npm start` (or a host like Vercel) |

---

## Step 1: Create the project

Course: chapters 1–2 (Getting started, CSS styling).

### What we ran

```bash
npx create-next-app@latest web --ts --tailwind --app --src-dir --import-alias "@/*" --use-npm --disable-git
npx shadcn@latest init -b radix -p nova      # same shadcn style as the Vite app
npx shadcn@latest add button
```

Then: swapped ESLint for oxlint + Prettier (same rules as the app), copied the theme tokens from the app's
`src/index.css` into `src/app/globals.css`, and added `web` to the root `.prettierignore` (web checks itself).

### The `app/` folder is the router

In the Vite app, routes are written in code (`<Route path="/login" …>`). In Next.js, **folders are routes**:

| File | URL | What it is |
| --- | --- | --- |
| `src/app/page.tsx` | `/` | the home page |
| `src/app/about/page.tsx` | `/about` | (coming in step 4) |
| `src/app/layout.tsx` | wraps every page | `<html>`, `<body>`, fonts, header/footer |

Only a file called `page.tsx` makes a URL public. Other files in a folder (components, helpers) are not pages.

### `layout.tsx` vs `page.tsx`

- **layout** = the frame that stays when you move between pages (it does not re-render on navigation).
- **page** = the content of one URL, swapped inside the layout.
- The root layout must render `<html>` and `<body>`: there is no `index.html` in Next.js.

### Server Components by default

Every component in `app/` runs **on the server** unless the file starts with `'use client'`.
The server turns it into HTML, so the browser (and Google) get real content, not an empty `<div id="root">`.
That is the big difference from the Vite app, where everything runs in the browser.

`components.json` has `"rsc": true` for this reason: shadcn adds `'use client'` to components that need the
browser (menus, dialogs) and leaves simple ones (Button) as server-friendly.

### `next/font`

`Figtree({ variable: '--font-figtree' })` downloads the font **at build time** and serves it from our own site.
No request to Google from the visitor, and no layout jump while the font loads (good for performance and SEO).

### dev, build, start

| Command | What it does |
| --- | --- |
| `npm run dev` | dev server on http://localhost:3000, rebuilds on save |
| `npm run build` | production build; prints the **route table** |
| `npm start` | serves the production build (run `build` first) |
| `npm run check` | typecheck + oxlint + Prettier check |

Reading the route table:

```
Route (app)
┌ ○ /
└ ○ /_not-found
○  (Static)  prerendered as static content
```

`○ Static` = the page was turned into HTML once, at build time. Every visitor gets the same file, very fast.
We meet the other symbols in step 7 (`◐` partial prerender: a static shell plus streamed parts) and step 11 (`ƒ`
dynamic: made on each request).

### `next.config.ts`

`cacheComponents: true` turns on Next.js 16's caching model (`'use cache'`). We use it in step 2 (the copyright year),
and it's why steps 7 and 8 put URL-dependent parts inside `<Suspense>`.

---

## Step 2: Header and footer

Course: chapter 5 (Navigating between pages).

### What we added

| File | What it is |
| --- | --- |
| `.env.example`, `.env` | `NEXT_PUBLIC_APP_URL`: where the Vite app runs (Log in / Sign up go there) |
| `src/config/env.ts` | the one place that reads env variables, like `src/config/env.ts` in the Vite app |
| `src/components/site-layout.tsx` | `SiteHeader`, `SiteFooter` (and the `Logo` they share), in one file |
| `src/app/layout.tsx` | renders `<SiteHeader />`, the page, `<SiteFooter />` |

### Shared layout = put it in `layout.tsx` once

The header and footer sit in the root layout, around `{children}`. Every page gets them for free, and when you
move between pages only `{children}` changes: the header is not re-rendered. In the Vite app the same job is done
by `DashboardLayout` + `<Outlet />`.

### `<Link>` vs `<a>`

| Use | When | Why |
| --- | --- | --- |
| `<Link href="/faq">` from `next/link` | a page **of this site** | no full page reload, and Next.js **prefetches** the page when the link scrolls into view (production only) |
| plain `<a href="…">` | **another site** (our Vite app, social links) | `<Link>` can't prefetch or client-navigate a different app, so it adds nothing |

That's why the logo is a `<Link>` and Log in / Sign up are `<a>`.

`<Button asChild>` makes the button **pass its look onto its child** (the `<a>`) instead of rendering a
`<button>`. A link that looks like a button stays a real link: right-click "open in new tab" works, and screen
readers announce it as a link.

### Env variables in Next.js

- `.env` is read automatically by `next dev` and `next build`. No library needed.
- **No prefix** = server only. Safe for secrets (API keys), never sent to the browser.
- **`NEXT_PUBLIC_` prefix** = also available in the browser. Next.js **pastes the value into the code at build
  time**. So: never a secret, and changing it needs a new `npm run build` (and a dev restart).
- Write it out in full: `process.env.NEXT_PUBLIC_APP_URL`. A dynamic lookup (`process.env[name]`) is not pasted in.

Compare with Vite: `VITE_` there is the same idea as `NEXT_PUBLIC_` here.

The app URL isn't a secret, and the mobile menu (a browser component, step 5) will need it, so it is
`NEXT_PUBLIC_`.

### Gotcha: `new Date()` and Cache Components

With `cacheComponents: true`, Next.js tries to turn every page into static HTML at build time. A value that is
different on every call (`new Date()`, `Math.random()`) breaks that, so the build **fails** if a component reads
one directly. Next.js makes you choose:

- **Same value for everyone for a while** → cache it with `'use cache'` (what the footer year does).
- **Fresh value per visitor** → `await connection()` inside a component wrapped in `<Suspense>`.

```tsx
async function CopyrightYear() {
  'use cache'
  return new Date().getFullYear()
}
```

That's why the route table now shows a revalidate time:

```
Route (app)      Revalidate  Expire
┌ ○ /                   15m      1y
```

The page is still static (`○`), but Next.js rebuilds it in the background at most every 15 minutes (the default
cache life). So on 1 January the year updates by itself, with no new deploy.

### Try it

1. `npm run dev` in `web/` (port 3000) and `npm run dev` in the repo root (port 5173).
2. Open http://localhost:3000: the header sticks to the top when you scroll, Log in / Sign up open the app.
3. Change `NEXT_PUBLIC_APP_URL` in `.env`, restart `npm run dev`: the links follow.

---

## Step 3: The home page

Course: chapter 3 (Optimizing fonts and images) for the idea of a fast first page; the rest is plain React.

### What we added

| File | What it is |
| --- | --- |
| `src/components/sections.tsx` | `Hero`, `HowItWorks`, `Features`, `CallToAction` (+ a small `SectionHeading`), in one file |
| `src/app/page.tsx` | thin: just lines the sections up inside `<main>` |
| `src/lib/app-urls.ts` | `APP_URLS`: every link into the Vite app (now used by the header **and** the home page) |
| `src/components/ui/card.tsx` | shadcn Card (`npx shadcn@latest add card`) |

### Content as data, outside the component

```tsx
const STEPS: Item[] = [{ icon: Search, title: 'Search your route', text: '…' }, …]
…
{STEPS.map(({ icon: Icon, title, text }) => …)}
```

The text lives in a list **outside** the component; the component only decides how one item looks. To add a
fourth step you add one object, not more JSX. (Later, when the FAQ comes from the backend, the list just comes
from a `fetch` instead.)

`icon: Icon` renames the field while destructuring: JSX needs a capital letter to treat it as a component
(`<Icon />`), a lowercase `<icon />` would be an HTML tag.

### "Find a ride" goes straight to the app's search page

`APP_URLS.findRide` is `/rider/search` in the Vite app. A logged-out visitor is sent to login by the app's
`ProtectedRoute`, which remembers the page and brings them back to it after login. So the marketing site doesn't
need to know anything about sessions.

### Every section is a Server Component

No `'use client'` anywhere: these sections have no state, no clicks handled in React, no effects. They render
on the server **once, at build time**, into the HTML file `.next/server/app/index.html`. Open it after
`npm run build` and search for "Share the ride": the text is in the HTML. That's what Google reads, and what the
visitor sees before any JavaScript runs.

Compare with the Vite app: its `index.html` has only `<div id="root"></div>`; the text appears after React
runs in the browser.

### Headings matter for SEO

- **One `<h1>` per page**: the hero's headline. It tells Google what the page is about.
- `<h2>` per section, `<h3>` inside a section. Don't skip levels for looks: style with Tailwind instead.
- Real lists (`<ol>` for ordered steps) and `<section>` help screen readers and search engines too.
- `id="how-it-works"` lets a link jump to the section: `/#how-it-works` (we'll use it in the header in step 4).

### Responsive with Tailwind breakpoints

Mobile first: classes without a prefix are for phones; `sm:` (≥ 640px) and `lg:` (≥ 1024px) add to them.

| Class | Phone | Tablet `sm:` | Desktop `lg:` |
| --- | --- | --- | --- |
| `grid sm:grid-cols-2 lg:grid-cols-4` | 1 column | 2 columns | 4 columns |
| `flex flex-col sm:flex-row` | buttons stacked | side by side | side by side |
| `text-4xl sm:text-6xl` | smaller headline | bigger | bigger |

Try it: open http://localhost:3000, then DevTools → device toolbar (Cmd + Shift + M), and pick a phone.

---

## Step 3b: Animations (GSAP, ScrollTrigger, Lenis)

Reference: https://vincentetdussault.com/carrieres/ (it uses exactly GSAP + ScrollTrigger + Lenis).

### What we added

```bash
npx -y npm@11 install gsap @gsap/react lenis
```

| Package | What it does |
| --- | --- |
| `gsap` | the animation engine: `gsap.from(el, { y: 48, opacity: 0 })` = "start from here, end where the CSS puts it" |
| `gsap/ScrollTrigger` | ties an animation to scrolling: play when it enters the screen, or `scrub` (move with the scrollbar) |
| `@gsap/react` | `useGSAP()`: like `useEffect`, but cleans every animation up for you when the component unmounts |
| `lenis` | smooth scrolling: the page glides to a stop instead of jumping per wheel tick |

| File | What it is |
| --- | --- |
| `src/components/motion.tsx` | the **only** `'use client'` file: `SmoothScroll`, `Reveal`, `ScrollRows`, `GrowOnScroll` |
| `src/components/sections.tsx` | new look + new `RouteRibbon` section; wraps content in the motion components |
| `src/app/layout.tsx` | renders `<SmoothScroll />` once for every page |
| `src/app/globals.css` | `@import 'lenis/dist/lenis.css'` (a few rules Lenis needs) |

### Which effect uses what

| Effect | Tool | Why that tool |
| --- | --- | --- |
| Hero words slide up one by one | **CSS** (`tw-animate-css`: `animate-in slide-in-from-bottom-8 delay-180`) | runs the moment the HTML arrives. A JS animation would first show the text, then hide it when React starts, then animate: a visible flash |
| Sections fade up on scroll (`Reveal`) | GSAP + ScrollTrigger, `start: 'top 85%'` | plays once when the top of the block reaches 85% down the screen |
| Route rows slide in opposite directions (`ScrollRows`) | GSAP, `scrub: true` | the animation's progress **is** the scroll position: scroll back, it goes back |
| CTA box grows (`GrowOnScroll`) | GSAP, `scrub: true` | same idea, on `scale` |
| Smooth scrolling | Lenis on GSAP's clock (`gsap.ticker`) | one clock for both, so scrubbed animations never stutter |

### The big Next.js lesson: a client island inside server components

`sections.tsx` has **no** `'use client'`. It imports `Reveal` (a client component) and passes server-rendered
content into it as `children`:

```tsx
<Reveal className="grid …">        ← client: runs in the browser, adds the animation
  {FEATURES.map(… <Card …/>)}      ← server: rendered to HTML, the text is in the page for Google
</Reveal>
```

`'use client'` marks a **boundary**: that component (and what it imports) is sent to the browser as JavaScript.
Content passed through `children` stays server-rendered. So: keep `'use client'` on small wrappers, not on
whole pages. Only `motion.tsx` ships to the browser here; the text and cards don't.

Why the wrappers need the browser: refs, `useEffect`, `window`, scrolling. None of that exists on the server.

### `useGSAP` and `{ scope: ref }`

```tsx
const ref = useRef<HTMLDivElement>(null)
useGSAP(() => { gsap.from(ref.current.children, { … }) }, { scope: ref })
return <div ref={ref}>{children}</div>
```

- `ref` points at the real DOM element once React has rendered it.
- `useGSAP` runs after render (like `useEffect`) and **reverts** every tween and ScrollTrigger it created on
  unmount. Without that, navigating away would leave triggers attached to removed elements.
- `ref.current.children` = the direct children, which is why `Reveal` staggers each card one after another.

### Respecting "reduce motion"

Some people turn on _Reduce motion_ in their OS (motion sickness, vestibular disorders). We check it everywhere:

- GSAP: `gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => …)` only animates when allowed.
- Lenis: skipped when `window.matchMedia(…)` says no.
- CSS: `motion-safe:animate-in` = Tailwind's variant for the same media query.

Try it: macOS System Settings → Accessibility → Display → Reduce motion. The page appears instantly, no motion.

### Gotchas we hit

- **Tailwind only sees full class names.** `delay-${n}` built at runtime is never generated. That's why
  `WORD_DELAYS` lists `'delay-100', 'delay-180', …` written out.
- **GSAP leaves inline styles.** After the fade-up, each card kept `style="transform: …"`, and inline styles beat
  Tailwind classes, so `hover:-translate-y-1` stopped working. `clearProps: 'transform,opacity'` removes them
  when the animation ends.
- **Name clash:** Tailwind's own `delay-180` is a _transition_ delay; `tw-animate-css` adds the _animation_
  delay to the same class. Check the built CSS: `.delay-180{…animation-delay:.18s}`.

### Step 3c: Hero ride card, masked headline, header that changes on scroll

**Masked headline (CSS only).** Each word sits in its own frame that hides overflow, and the word starts 110%
below it:

```tsx
<span className="inline-block overflow-hidden pb-[0.1em]">          ← the mask
  <span className="inline-block motion-safe:slide-in-from-bottom-[110%] …">Share</span>
</span>
```

The word is invisible until it rises past the frame's bottom edge, so it looks like it comes up from behind a line.
`pb-[0.1em]` gives letters like "p" room so their tails aren't cut off.

**Ride card = a picture of the product.** `HeroRideCard` shows what a search result looks like. The ride is made
up, so the whole card has `aria-hidden`: screen readers and Google skip it, and nobody mistakes it for a real ride.

**`ScrollHeader`: a client component that only wraps.**

```tsx
<ScrollHeader>                 ← client: usePathname + scroll listener, picks the classes
  <Logo /> <nav>…</nav>        ← server: plain HTML passed as children
</ScrollHeader>
```

- `usePathname()` (from `next/navigation`) = the current URL path. Only on `/` is there a dark hero to see
  through, so other pages always get the light header.
- `addEventListener('scroll', …, { passive: true })` tells the browser we never block scrolling, so it stays
  smooth. The cleanup function removes the listener when the component unmounts.
- The hero uses `-mt-14` to slide up **under** the sticky header (`h-14`). The two sizes must match exactly: with
  `py-3` + a 1px border the header was 57px, which left a 1px light line at the top. A fixed `h-14` (border
  included) fixed it.

---

## Step 4: The FAQ page (our first new route)

Course: chapter 4 (Creating layouts and pages) and chapter 15 (Adding metadata).
Concepts from Part 0 used here: 4 (server vs client), 5 (routing), 6 (special files), 7 (data), 8 (metadata).

### What we added

| File | Why |
| --- | --- |
| `src/app/faq/page.tsx` | the page. The folder name `faq` **is** the URL `/faq` |
| `src/lib/faqs.ts` | the `Faq` type (same shape as the future backend), mock data, `getFaqs()` |
| `src/app/not-found.tsx` | our 404 page (special file name) |
| `src/components/sections.tsx` | new `PageHero`: the dark opening of every inner page |
| `src/components/site-layout.tsx` | `NAV_LINKS` in the header (hidden on phones until the mobile menu) and footer |
| `src/app/layout.tsx` | `title.template` |
| `src/app/icon.svg`, `src/app/apple-icon.tsx` | the favicon and iPhone icon (the default `favicon.ico` was removed) |
| `src/components/ui/accordion.tsx`, `badge.tsx` | shadcn components |

### Reading `faq/page.tsx` from top to bottom

```tsx
export const metadata: Metadata = { title: 'FAQ', description: '…' }
```

Next.js reads this export at build time and writes `<title>` and `<meta name="description">` into the HTML. The
root layout has `title: { default: 'Car Pool', template: '%s · Car Pool' }`, so `'FAQ'` becomes
**`FAQ · Car Pool`**. Pages without a title (home) get the `default`.

```tsx
export default async function FaqPage() {
  const faqs = await getFaqs()
```

An **async component**. This is impossible in the Vite app: React in the browser can't pause rendering to wait.
A Server Component can, because it runs before the HTML exists. `getFaqs()` returns mock data today; tomorrow it
will `fetch('/api/public/faqs')` and this line won't change. That's why the mock has the **exact** backend
shape and lives behind a function.

```tsx
{FAQ_CATEGORIES.map((category) => { const items = faqs.filter(…).sort(…) … })}
```

Plain JavaScript on the server: group by category, sort by `order` (the backend's field). No `useMemo` needed:
this runs once at build, not on every render in the browser.

```tsx
<Accordion type="single" collapsible> … </Accordion>
```

shadcn's `accordion.tsx` starts with `"use client"`: opening and closing needs state and clicks, so it runs in
the browser. Our page stays a Server Component and simply **uses** it. The questions are rendered into the HTML;
only the accordion's open/close code is sent as JS.

`type="single"` = one answer open at a time; `collapsible` = clicking the open one closes it.

### SEO gotcha: closed accordion answers are not in the HTML

We checked `.next/server/app/faq.html`: the 13 questions are there, but the **answers are empty** until opened
(Radix renders `children` only when open). Google wouldn't index them.

Fix: **JSON-LD** structured data, a `<script type="application/ld+json">` listing every question and answer in
the schema.org `FAQPage` format. Search engines read it even though visitors don't see it.

```tsx
dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
```

`dangerouslySetInnerHTML` puts raw text inside the tag (React would otherwise escape it). The `.replace` matters:
FAQ answers will soon be written by an admin. An answer containing `</script><script>…` would close our script
and run code on every visitor's browser (an XSS attack). `<` is `<` in a form JSON understands but HTML
doesn't treat as a tag.

Test it later: https://search.google.com/test/rich-results (needs the site to be deployed).

### `<Link>` in the header

`NAV_LINKS` uses `<Link href="/faq">` because it's a page **of this site**:

- Clicking it doesn't reload the page. Next.js swaps only `{children}` of the layout, so the header, Lenis and
  fonts stay as they are.
- In production, Next.js **prefetches** `/faq` when the link scrolls into view, so the click feels instant.
- `/#how-it-works` jumps to the section with that `id` on the home page.

Compare: Log in / Sign up are `<a>`, because they go to a different app.

### `not-found.tsx`

A special file: Next.js shows it for any URL with no `page.tsx` (try http://localhost:3000/nope). We needed our
own because the header is see-through at the top of every page, which only works if every page, 404 included,
opens with a dark hero. The default 404 has a white background, so the header text would vanish.

### The favicon: two special files

| File | How it's made | Who uses it |
| --- | --- | --- |
| `app/icon.svg` | a plain image file; Next.js adds `<link rel="icon" …>` | browser tabs (sharp at any size) |
| `app/apple-icon.tsx` | **code** that draws a PNG with `ImageResponse` (from `next/og`), at build time | iPhone "Add to Home Screen" |

`ImageResponse` turns JSX into an image. It can't read Tailwind or CSS variables, so it's the one place we use
inline `style` and the hex colour of `--primary` (`#B9532F`). The same API makes social-share images later
(`opengraph-image.tsx`, step 11).

### Env variables: no fallback for required values

`env.ts` used to say `process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:5173'`. A production build without the
variable would then succeed and ship Log in buttons pointing at `localhost`, broken for every visitor. Now
`required()` throws, and the build stops with a clear message. Rule: **a missing setting should fail loudly, not
fall back to a dev value**.

`env.ts` is meant to be committed: it holds only variable **names**. The values live in `.env` (git-ignored, one per
computer/server), and `.env.example` (committed) lists what to set.

### Mock data, and what the backend must provide

The table "Where the marketing site uses each endpoint" in `BACKEND-public-endpoints.md` lists every section that
needs the backend and what it shows meanwhile. When an endpoint arrives, we replace the body of one function
(`getFaqs()`), add a Zod schema to check the response, and decide how long to cache it.

---

## Step 4b: Project structure, Zod and tests (same rules as the admin app)

Steps 1-4 above mention `sections.tsx`, `site-layout.tsx`, `lib/faqs.ts` and `lib/app-urls.ts`. They were split
up in this step; the table below says where everything went.

### The structure

```
src/
  app/                         routes only: thin page.tsx files (Next.js special files)
  components/                  shared UI, one component per PascalCase file (like the admin app)
    ui/                        shadcn (generated)
    SiteHeader  ScrollHeader  SiteFooter  Logo  PageHero  SectionHeading  CallToAction
    motion.tsx                 small client animation wrappers, grouped in one file (like admin's form.tsx)
  features/
    home/components/           Hero  HeroRideCard  RouteRibbon  HowItWorks  WhyPool
    faq/
      api/faqSchema.ts         Zod schema + types (z.infer)
      api/faqApi.ts            listFaqs(): the only function that "calls" GET /api/public/faqs
      api/faqMock.ts           mock data, until the endpoint exists
      components/              FaqList  FaqJsonLd
      faq.ts                   the module's helpers: FAQ_CATEGORY_LABELS, groupFaqsByCategory()
      __tests__/               faq.test.ts, faqSchema.test.ts
  constants/routes.ts          ROUTES (this site), APP_URLS (the Vite app), NAV_LINKS
  lib/animation.ts             ENTER: the shared CSS entrance classes
  config/env.ts
```

| Before | Now |
| --- | --- |
| `components/sections.tsx` (320 lines) | `features/home/components/*` + `components/PageHero`, `SectionHeading`, `CallToAction` |
| `components/site-layout.tsx` | `components/SiteHeader`, `SiteFooter`, `Logo` |
| `ScrollHeader` inside `motion.tsx` | `components/ScrollHeader.tsx` (it isn't an animation) |
| `lib/faqs.ts` | `features/faq/` (schema, api, mock, helpers, components, tests) |
| `lib/app-urls.ts` | `constants/routes.ts` (+ `ROUTES` for this site's own paths) |

**What goes where (the same question as in the admin app):**

- Used by **one page/feature** → `features/<feature>/components/`.
- Used by **several pages** → `components/`.
- A **path** → `constants/routes.ts`. Never `href="/faq"` in a component.
- A **pure function** (no JSX) → the module's `<module>.ts`, with a test.
- `app/` only contains what Next.js gives meaning to (`page`, `layout`, `not-found`, `icon`…). A page is "fetch
  the data, line up components".

### Next.js gotcha: plain values can't come out of a `'use client'` file

`ENTER` used to live next to the components. If it had moved into `motion.tsx`, server components importing it
would get a broken value: a `'use client'` file can only hand **components** to the server (as "client
references"), not strings or objects. Shared values go in a normal file: `lib/animation.ts`.

### Zod: the same API rules as the admin app

```ts
// faqSchema.ts
export const faqCategorySchema = z.enum(['GENERAL', 'RIDERS', 'DRIVERS', 'PAYMENTS', 'SAFETY'])
export const faqSchema = z.object({ id: z.string(), question: z.string(), … })
export type Faq = z.infer<typeof faqSchema>          // the type comes FROM the schema, never written twice
```

```ts
// faqApi.ts
// GET /api/public/faqs → every published FAQ (a plain array). …
export async function listFaqs(): Promise<Faq[]> {
  return faqsSchema.parse(faqMock)
}
```

Why parse mock data? It proves the mock really has the backend's shape (a test checks it). When the endpoint
arrives, the body becomes "fetch, then `faqsSchema.parse(json)`", and a wrong server response fails loudly here
instead of breaking the page somewhere deeper.

`faqCategorySchema.options` gives the category list in order, so `groupFaqsByCategory` doesn't need a second
hand-written list (admin rule: "use `xSchema.options`").

Differences from the admin app, on purpose:

- **No `signal?: AbortSignal`** argument: that exists so TanStack Query can cancel a request when the user leaves
  the page. `listFaqs()` runs on the server at build time; there's nothing to cancel.
- **No `api()` / axios client yet.** We'll add `services/api/` when the first real endpoint arrives. Server-side
  Next.js uses `fetch` (it plugs into Next.js caching), not axios.

### Tests (Vitest)

`npm run test` (also part of `npm run check` now). Same rules as the admin app: one `describe` per function,
names "input → result", a `faq()` factory with overrides.

- `faq.test.ts`: `groupFaqsByCategory` (empty, category order, sort by `order`, empty categories dropped).
- `faqSchema.test.ts`: a server-shaped item parses; extra fields are dropped; bad items (unknown category,
  missing answer, order as text) are rejected; the mock passes the schema.

`vitest.config.mts` gives Vitest the `@/` alias. `.mts` = "this file is a modern ES module": the web
`package.json` has no `"type": "module"`, so a `.ts` config would be loaded the old (CommonJS) way and Vite warns
about it.

### Can we use TanStack Query like the admin app? Yes, but not for this

TanStack Query's job is **data in the browser**: fetch after the page loads, show a spinner, cache, refetch,
cancel. That's what a logged-in dashboard needs.

The FAQ page is a **Server Component**: the data is fetched **before the HTML exists**. Using `useQuery` there
would mean:

1. the page needs `'use client'` → the FAQ text is no longer in the HTML (bad for Google),
2. the visitor waits for a spinner while the browser fetches,
3. more JavaScript is sent.

So for content pages (FAQ, home, routes) the Next.js way is `await` in a Server Component.

**Where TanStack Query does fit on this site: the public ride search** (backend endpoint 1). The visitor types
places and dates, results change without a page reload, old requests get cancelled: that's interactive,
in-browser data. When we build it, we'll add `QueryClientProvider` (in a small client `providers.tsx`) and a
`useRideSearch` hook, the same pattern as the admin app's hooks.

| Data | Tool | Example |
| --- | --- | --- |
| Same for every visitor, known before the page loads | `await` in a Server Component | FAQ, popular routes, stats |
| Changes while the visitor uses the page | TanStack Query in a Client Component | ride search, place autocomplete |
| Sending something (a form) | Server Action (or a TanStack mutation) | contact form |

---

## Step 5: The "For drivers" page (route #2) and the active header link

Concepts from Part 0 used here: 4 (server vs client), 5 (routing), 7 (data).

### What we added

| File | Why |
| --- | --- |
| `src/app/drivers/page.tsx` | the page: folder `drivers` = URL `/drivers` |
| `src/features/drivers/components/DriverBenefits.tsx`, `DriverSteps.tsx` | the page's two own sections (content lists + shared components) |
| `src/components/NumberedSteps.tsx` | the "01 02 03" layout, moved out of `HowItWorks` (now used twice) |
| `src/components/IconCards.tsx` | the icon cards, moved out of `WhyPool` (now used twice) |
| `src/components/NavLink.tsx` | header link that knows if it's the current page (`'use client'`) |
| `src/components/CallToAction.tsx` | now takes optional `title`, `text`, `label`, `href` |
| `src/constants/routes.ts` | `ROUTES.drivers` + a "For drivers" entry in `NAV_LINKS` |

### Reuse when it's needed a second time

On the home page, the "01 02 03" layout lived inside `HowItWorks`. As long as only one page used it, that was
the simplest place. The drivers page needs the same layout with different steps, so now:

```
NumberedSteps (components/)          ← how a step looks: the layout, once
  ├─ HowItWorks  passes STEPS (3)    ← what the home page says
  └─ DriverSteps passes STEPS (4)    ← what the drivers page says
```

The component takes **data as props**; each feature keeps its own **content list**. Same idea for `IconCards`
(used by `WhyPool` and `DriverBenefits`) and `CallToAction` (default text for most pages, custom text for drivers).

### One page, two features: `app/` puts them together

```tsx
export default async function DriversPage() {
  const driverFaqs = (await listFaqs()).filter((faq) => faq.category === 'DRIVERS')
  …
  <DriverBenefits />            ← features/drivers
  <DriverSteps />
  <FaqList faqs={driverFaqs} /> ← features/faq, reused with a filtered list
```

The drivers feature doesn't import the FAQ feature; the **page** uses both. Features stay independent, and the
page is the place where they meet (like the admin app's pages using several modules' hooks).

`listFaqs()` is now called by two pages. At build time that's free. When it becomes a real `fetch`, Next.js
**caches** the response, so both pages share one request (we'll see this in the data step).

### Active link: why `NavLink` is a client component

```tsx
'use client'
export function NavLink({ href, label }: NavLinkProps) {
  const isActive = usePathname() === href
  return (
    <Button asChild variant="ghost" className={cn(isActive && 'text-primary')}>
      <Link href={href} aria-current={isActive ? 'page' : undefined}>{label}</Link>
    </Button>
  )
}
```

- `usePathname()` is a **hook** that reads the current URL. Hooks only exist in client components, hence
  `'use client'`. Only this small link is a client component: `SiteHeader` stays a server component.
- Why not pass the path from the page instead? The header lives in the **layout**, and a layout doesn't
  re-render when you navigate (Part 0, section 6), so it can't be told the new path. A client component that
  reads the URL itself always knows.
- Client components still render on the server first. We checked `.next/server/app/drivers.html`: the "For
  drivers" link already has `aria-current="page"` in the HTML, before any JavaScript runs.
- `aria-current="page"` makes screen readers say "current page"; `text-primary` shows it visually.

### Header gets crowded: `md:` instead of `sm:`

Three page links + Log in + Sign up don't fit at 640px (`sm`), so the page links now appear from 768px (`md`).
Below that they're hidden until the mobile menu (step 6).

### Metadata

`title: 'For drivers'` + the root template → `<title>For drivers · Car Pool</title>`. Each page has its own
`description`, which is what Google usually shows under the title in search results.

## Step 5b: making the drivers page less plain

Two sections were redesigned: identical cards and plain columns become a **bento grid** and a **scroll timeline**.

### Bento grid (`DriverBenefits`)

- Cards of different sizes: `lg:grid-cols-3`, and two cards take `lg:col-span-2`, so the rows go big + small, small + big.
- Each card shows a small **picture of the product** (fuel split, route, seats, booking alerts) instead of a lone
  icon. They're plain server components made of Tailwind boxes, marked `aria-hidden` because they're decoration with
  example numbers.
- `BenefitCard` is the shared frame (picture on top, text below). The picture comes in as `children`. (Step 6
  moved it to `components/BentoCard.tsx` when the home page needed it too.)

### Count-up number (`CountUp` in `motion.tsx`)

- The server renders the **final** number (`900`), so search engines and people without JavaScript see the real value.
- In the browser, GSAP sets it to 0 and animates a plain object `{ value: 0 }` up to 900, writing the rounded value on
  every frame (`onUpdate`). The cleanup puts the final number back when motion is turned off.

### Scroll timeline (`StepProgress` in `motion.tsx`)

- The heading column is `lg:sticky lg:top-32 lg:self-start`: it stays on screen while the steps scroll past.
  `self-start` matters: in a grid, the item would otherwise stretch to the full row height and have nowhere to stick.
- Each step has a `data-step`, its circle a `data-step-dot`, and the line to the next step a `data-step-line`.
  The client component finds them with `querySelectorAll`, so the markup itself stays a server component.
- The line fills with `scaleY: 0 → 1` + `scrub` (from `origin-top`). The circle gets a `data-active` attribute, and
  Tailwind's `data-active:bg-primary` styles it. GSAP only flips the attribute; the look stays in Tailwind classes.

## Step 6: a design pass over the whole site

### What changed

- **Header:** the active link gets a pill background. Below `md`, a menu button opens a shadcn `Sheet` (`MobileMenu`).
- **Footer:** dark, with link columns and a large faded "Pool" wordmark.
- **Page openings:** a dot texture (`DotGrid`) and a second glow; the eyebrow became a small pill.
- **Home:** a trust row in the hero, the scroll timeline for How it works, a bento grid for Why Pool, and a new
  "Two ways to Pool" section (rider card / driver card).
- **FAQ:** a sticky topic list on the left (jump links to `#general`, `#riders`, …), and each question is a card.

### Shared once it's used twice

`BentoCard` and `StepTimeline` moved from the drivers feature to `components/` because the home page uses them too.
`IconCards` and `NumberedSteps` lost their last users and were deleted. `DotGrid` exists because Hero and PageHero
both needed the same texture.

### `MobileMenu` is a client component

It has state (`open`), and a link click must close the panel (`onClick={() => setOpen(false)}`): both need the
browser. The header around it stays a server component. Radix dialogs need a `SheetTitle` for screen readers; ours
is `sr-only` (visually hidden) because the logo already shows where you are.

### Overriding a shadcn class

`SheetContent` sets its width with `data-[side=right]:w-3/4`. A plain `w-full` loses to it, because the
`data-[…]` version is a more specific CSS selector. The fix is to use the same variant: `data-[side=right]:w-full`.

### Jump links and the sticky header

Each FAQ group has `id` + `scroll-mt-24`: when you jump to it, the browser stops 6rem early, so the heading isn't
hidden under the sticky header. `#how-it-works` uses `scroll-mt-14` (the header height) for the same reason.

## Step 7: popular route pages (dynamic routes)

One file, `app/routes/[slug]/page.tsx`, makes a page for every route: `/routes/ahmedabad-to-vadodara`,
`/routes/mumbai-to-pune`, … The square brackets make that folder a **dynamic segment**: whatever is in the URL there
arrives in the page as `params.slug`.

| React Router (the Vite app)                   | Next.js                                          |
| --------------------------------------------- | ------------------------------------------------ |
| `<Route path="/routes/:slug" element={…} />`  | a folder named `[slug]` with a `page.tsx`        |
| `const { slug } = useParams()`                | `params` prop (a **Promise**: `await params`)    |
| `generatePath(ROUTES.x, { slug })`            | `ROUTES.popularRoute(slug)`, a plain function    |

### The pieces

- **`generateStaticParams`** returns `[{ slug: 'ahmedabad-to-vadodara' }, …]`. The build renders each of those
  pages ahead of time, so they're as fast as the home page (`○` in the build output). The `◐ /routes/[slug]` line is
  the shell for any other slug, rendered on its first visit.
- **`generateMetadata`** is the async version of `export const metadata`: each route gets its own `<title>`
  ("Mumbai to Pune rides · Car Pool"), which is what search engines show.
- **`notFound()`** (from `next/navigation`) stops rendering and shows `app/not-found.tsx`. With `cacheComponents`,
  `dynamicParams = false` isn't available, so the page itself must call `notFound()` for unknown slugs. The 404 page
  is streamed with `<meta name="robots" content="noindex">`, so search engines skip it.
- **`PageProps<'/routes/[slug]'>`** is a global type Next **generates** from the `app/` folders. That's why
  `typecheck` now runs `next typegen` first: in a fresh clone the types don't exist yet.

### Instant navigation: don't await `params` at the top

Next 16.3 prefetches one **shared shell** per route, so clicking any route chip can paint at once. Awaiting `params`
in the page ties the whole page to one URL and breaks that (the dev badge showed "1 Insight"). The fix:

```tsx
export default function PopularRoutePage({ params }: PageProps<'/routes/[slug]'>) {
  return (
    <main>
      <Suspense fallback={<PopularRouteSkeleton />}>
        <PopularRouteDetails params={params} /> {/* awaits params inside */}
      </Suspense>
      <CallToAction />
    </main>
  )
}
```

The shell (`main` + `CallToAction`) is shared; the URL-specific part streams in behind a skeleton the same size as the
real content, so nothing jumps. On a first visit the HTML already holds everything (the pages are prebuilt); the
skeleton only flashes during client-side navigation.

### The module

`features/popular-routes/` follows the FAQ pattern: schema (`popularRouteSchema`, `publicRideSchema`,
`popularRouteDetailSchema` via `.extend`), request functions that parse mock data until the backend has
`GET /api/public/routes[/{slug}]` (section 4), and `popularRoutes.ts` with `formatPrice` / `formatDeparture` (the same
`Intl` settings as the Vite app). `RouteRibbon` moved here from `home`: it's about routes, and one feature must not
import another. The home page imports it like any other section.

(Step 8 moved `publicRideSchema`, the ride card and the two format helpers to `features/shared/rides/`, because the
ride search shows the same cards.)

## Step 8: public ride search (`next/form` and `searchParams`)

The BlaBlaCar-style feature: pick two cities on the home page, see up to 5 rides on `/rides`, log in to book.

### What we added

| File | What it is |
| --- | --- |
| `features/shared/rides/` | `publicRideSchema`, `PublicRideCard`, `formatPrice` / `formatDeparture`: moved here from `popular-routes` because two features show rides now |
| `features/ride-search/rideSearch.ts` | `CITIES` (with coordinates), `readRideSearch` (URL → safe values), `toSearchRidesParams` (→ the request params) |
| `features/ride-search/api/` | `rideSearchResultSchema` (`{ total, items }`), `searchPublicRides()`, a mock that makes rides from the two cities |
| `features/ride-search/components/RideSearchForm.tsx` | the search box (home hero and `/rides`) |
| `features/ride-search/components/RideResults.tsx`, `RideMatches.tsx`, `RideResultsSkeleton.tsx` | the results area |
| `app/rides/page.tsx` | the results page |
| `components/ui/native-select.tsx`, `input.tsx`, `label.tsx` | shadcn controls |

### The URL is the state

In the Vite app, search filters live in the URL through `useListParams`. Here it's the same idea, with even less
code: the form is a **GET form**, so submitting it simply goes to

```
/rides?from=ahmedabad&to=vadodara&date=2026-12-22&seats=2
```

and the page reads those values on the server. No `useState`, no `onSubmit`, no TanStack Query. The result can be
bookmarked and shared, and the back button works.

```tsx
import Form from 'next/form'

<Form action={ROUTES.rides}>
  <NativeSelect name="from" required>…</NativeSelect>
  …
  <Button type="submit">Search</Button>
</Form>
```

`<Form>` from `next/form` is a normal `<form>` that Next turns into a **client-side navigation** (no full page
reload) once JavaScript has loaded. Before that, it still works as a plain HTML form. Each field's `name` becomes a
URL param.

Why `NativeSelect` and not shadcn's `Select`? The Radix `Select` is a custom widget; a real `<select>` submits with
the form for free, opens the phone's own picker, and needs no JavaScript.

### Reading `searchParams`

```tsx
export default function RidesPage({ searchParams }: PageProps<'/rides'>) {
  return (
    <Suspense fallback={<RideResultsSkeleton />}>
      <RideResults searchParams={searchParams} />   {/* awaits it inside */}
    </Suspense>
  )
}
```

`searchParams` is a Promise like `params`, and the same Step 7 rule applies: await it **inside** `<Suspense>`, so the
page shell (hero, call-to-action) is shared and the results stream in. The build marks `/rides` as `◐`: a static
shell with a part that's made per request.

`readRideSearch` reads the values **safely**, the same rule as the Vite app's `readXxxFilters`: an unknown city, a
day that doesn't exist (`2026-02-31`, which JavaScript would quietly turn into 3 March) or `seats=9` become
`undefined` / the default, never an error.

### Time zones

The visitor picks "22 Dec". In India that day is `22 Dec 00:00` to `23:59:59` **IST** (UTC+5:30); the backend wants
UTC, so we send `2026-12-21T18:30:00.000Z` to `2026-12-22T18:29:59.000Z`. Writing the offset into the string
(`new Date('2026-12-22T00:00:00+05:30')`) does the conversion without any date library, and the test pins it.

### Why the results page is `noindex`

```ts
export const metadata = { robots: { index: false, follow: true } }
```

Every search makes a different URL with results that change hourly: thin, duplicate pages search engines don't like.
The popular route pages (Step 7) are the SEO pages; the search is for people.

### The hero takes the form as `children`

`Hero` lives in `features/home` and `RideSearchForm` in `features/ride-search`. Features don't import each other,
so `app/page.tsx` combines them: `<Hero><RideSearchForm /></Hero>`. The page is where features meet.

---

## Step 9: live stats and testimonials

Two more home sections, each its own small module with the FAQ pattern (schema, api, mock, component, tests).

| Module | Endpoint (backend doc) | Component |
| --- | --- | --- |
| `features/stats/` | `GET /api/public/stats` (section 2) | `StatsStrip`: 4 numbers that count up (`CountUp` from Step 5b) |
| `features/testimonials/` | `GET /api/public/testimonials` (section 6) | `Testimonials`: quote cards |

### Async components inside a sync page

`app/page.tsx` is **not** async, but `StatsStrip` and `Testimonials` are (`await getStats()`). That's fine: every
server component can fetch its own data. The page only arranges sections; each section gets what it needs. In the
Vite app you'd write one `useQuery` per component; here it's one `await` per component.

### Optional data, empty data

- `kmShared` is `.optional()` in the schema because the backend may leave it out; the strip then shows 3 numbers.
- `Testimonials` returns `null` when the list is empty: no heading over nothing.
- `city` is `.nullable()`: the server sends `null`, not a missing field. `?` vs `null` is decided in the backend doc,
  and the schema follows it.

**Before going live:** the stats and testimonial mocks are made up. They're marked in the mock files, and must be
replaced by the real endpoints (or the sections removed) before real visitors see the site.

---

## Step 10: Safety page, and a Contact form with a Server Action

### Safety page

A content page like `/drivers`: `features/safety/components/SafetyChecks.tsx` (the three checks), `SafetyTips.tsx`
(riders / drivers), the `SAFETY` FAQs (`FaqList`, filtered in the page), and a new shared `ContactPrompt` box (also
on the FAQ page).

### Server Actions: the big new idea

So far every page only **reads** data. The contact form **sends** some. In the Vite app that's: a form library, an
`onSubmit`, an axios `POST`, a mutation hook. In Next.js:

```ts
// features/contact/actions.ts
'use server'

export async function sendContactMessage(_previous: ContactFormState, formData: FormData): Promise<ContactFormState> {
  const values = readContactForm(formData)
  const parsed = contactMessageSchema.safeParse(values)
  if (!parsed.success) return { status: 'invalid', values, errors: firstErrors(parsed.error) }
  await createContactMessage(parsed.data)
  return { status: 'sent' }
}
```

`'use server'` at the top of a file means: **these functions run only on the server**, but client components may
call them. Next.js turns the call into a POST request behind the scenes. No API route, no URL, no `fetch` written
by us. The browser never sees the function's code, the backend URL or any secret.

```tsx
// features/contact/components/ContactForm.tsx
'use client'

const [state, formAction, pending] = useActionState(sendContactMessage, { status: 'idle' })

<form action={formAction} noValidate>
  <Input name="name" defaultValue={state.values?.name} aria-invalid={Boolean(state.errors?.name)} />
  <FieldError>{state.errors?.name}</FieldError>
  …
  <Button type="submit" disabled={pending}>Send message</Button>
</form>
```

- `useActionState` (from React 19) gives three things: the **last state** the action returned, a `formAction` to put
  on `<form action>`, and `pending` while it runs (spinner + disabled button).
- The action gets `(previousState, formData)` and returns the next state. Here the state holds the field errors and
  the typed values, so the form shows messages under the fields and keeps what the user typed.
- `defaultValue={state.values?.name}`: React resets a form after an action runs, back to its `defaultValue`s. Passing
  the submitted values as the new defaults keeps the user's text after an error.
- `noValidate` turns off the browser's own bubbles, so the user sees **our** messages from the Zod schema.

### It works without JavaScript

A `<form action={serverAction}>` is a real HTML form. Before JavaScript loads (slow phone, JS blocked), submitting
it does a normal POST, the action runs, and the page comes back with the errors or the success panel. We tested it
both ways with Playwright: same errors, same success. This is called **progressive enhancement**.

### Validation on the server

The browser can be bypassed (anyone can POST anything), so the **server** must validate. The Zod schema runs inside
the action. It trims text, removes spaces from the phone number (`+91 98000 00000` → `+919800000000`) and turns an
empty phone into `undefined` (left out of the request). The messages in the schema are exactly what the user reads,
and the tests check them (`errorsOf`, like the Vite app's `authSchema.test.ts`).

### Why not TanStack Form here?

The Vite app's rule is "every form uses TanStack Form": it gives instant client-side validation in a single-page
app. On this site a Server Action gives server validation, a pending state and no-JS support with less code. This
form has five fields and one submit; if it ever needs live validation while typing, TanStack Form can be added
around the same Server Action.

---

## Step 11: SEO files and a safety net

### `metadataBase` and the site URL

Share images and sitemaps need **absolute** URLs (`https://pool.example/…`), so the site must know its own address:
a new env variable, `NEXT_PUBLIC_SITE_URL`. In `layout.tsx`:

```ts
metadataBase: new URL(env.siteUrl),
openGraph: { siteName: 'Car Pool', type: 'website', locale: 'en_IN' },
twitter: { card: 'summary_large_image' },
```

Every page now gets `og:title`, `og:description` and `og:image` tags from its own `metadata`; WhatsApp, LinkedIn and
X use them for the link preview.

Why `NEXT_PUBLIC_`? `env.ts` is also imported by client components (through `constants/routes.ts`). A variable
without the prefix is `undefined` in the browser, and `required()` would throw there. The site URL isn't secret, so
making it public is fine.

### Files that generate files

| File | Becomes | What it does |
| --- | --- | --- |
| `app/sitemap.ts` | `/sitemap.xml` | the 5 content pages + every popular route (from `listPopularRoutes()`); `/rides` left out |
| `app/robots.ts` | `/robots.txt` | "every crawler may read everything; the sitemap is here" |
| `app/opengraph-image.tsx` | the default share picture | dark card: logo, eyebrow, title, line |
| `app/routes/[slug]/opengraph-image.tsx` | one picture per route | "Mumbai to Pune · 23 upcoming rides" |

They're code, not static files, so they stay correct when data changes: a new route from the backend appears in the
sitemap and gets its own picture without anyone editing an XML file. Both images use one drawing function,
`lib/shareImage.tsx` (`ImageResponse`, inline styles: Tailwind doesn't work inside images).

The build shows `ƒ /routes/[slug]/opengraph-image`: made on request (then cached), not at build time.

### `error.tsx`

If a page throws (say the backend is down), Next.js shows `app/error.tsx` **inside the layout**: the header and
footer stay, only the page area is replaced. It must be a client component (`'use client'`) because it's a React
error boundary, and Next 16 gives it a `retry()` function ("Try again" re-renders the page) instead of the older
`reset()`. An error in `layout.tsx` itself would need `global-error.tsx` (its own `<html>`); we don't have one.

### One config fix

The build warned about **two lockfiles** (the repo root's and `web/`'s) and guessed the root folder wrong.
`turbopack.root: path.resolve(__dirname)` in `next.config.ts` tells it `web/` is the project.

---

## After the steps: what's left, and it's yours

### 1. Switch each mock to the real endpoint

Send `BACKEND-public-endpoints.md` to the backend developer. When an endpoint ships, the change is in **one
`*Api.ts` function**; schemas, components and pages stay as they are.

| Function | File | Endpoint |
| --- | --- | --- |
| `searchPublicRides` | `features/ride-search/api/rideSearchApi.ts` | 1 |
| `getStats` | `features/stats/api/statsApi.ts` | 2 |
| `listFaqs` | `features/faq/api/faqApi.ts` | 3 |
| `listPopularRoutes`, `getPopularRoute` | `features/popular-routes/api/popularRoutesApi.ts` | 4 |
| `createContactMessage` | `features/contact/api/contactApi.ts` | 5 |
| `listTestimonials` | `features/testimonials/api/testimonialsApi.ts` | 6 |

Your task list for the first real endpoint (then repeat per endpoint):

1. **Env:** add `API_URL` (the backend, **no** `NEXT_PUBLIC_`: only the server calls it) to `.env`, `.env.example`
   and a **server-only** env file (for example `src/config/serverEnv.ts` starting with `import 'server-only'`), so it
   can never end up in the browser bundle (`npx -y npm@11 install server-only`).
2. **Client:** a small `services/api/api.ts` (like the Vite app's): `fetch(API_URL + path)`, check `response.ok`,
   read `{ message }` from error responses into an `ApiError`, parse the body with the schema passed in.
3. **Caching:** in each GET function add `'use cache'` and `cacheLife('minutes')` (or `'hours'` for stats). Read
   `node_modules/next/dist/docs/` → `cacheLife` first; that's what keeps the backend from being called on every
   visit.
4. **404 → null:** in `getPopularRoute`, a `404` must return `null` (the page calls `notFound()`).
5. **Contact:** in `createContactMessage`, POST the body and forward the visitor's IP (`headers()` from
   `next/headers` → `x-forwarded-for`) for the backend's rate limit. Any `ApiError` message is shown by the form.
6. **Tests:** keep the schema tests; remove or rename the "mock data → passes the schema" tests; fake `fetch` for the
   client like `services/api/__tests__/client.test.ts` in the Vite app.
7. **Delete** the mock file once nothing imports it, and remove the "made-up" sections' mocks before launch.

### 2. Photos and parallax

Put four free stock photos (Unsplash or Pexels, check the licence) in `web/public/images/`:
`hero.jpg` (wide), `commute.jpg`, `road-trip.jpg`, `highway.jpg` (portrait). Then ask for the parallax step: it
uses `next/image` (automatic resizing, lazy loading, no layout shift) and a GSAP `scrub` like `ScrollRows`.

### 3. Deploying

- **Vercel** (made by the Next.js team): import the repo, set **Root Directory** to `web`, add the env variables
  (`NEXT_PUBLIC_APP_URL` = the deployed Vite app, `NEXT_PUBLIC_SITE_URL` = this site's domain, later `API_URL`).
  Every push builds a preview URL.
- **Any Node server:** `npm run build` then `npm start` inside `web/`, with the same env variables.
- Remember: `NEXT_PUBLIC_*` values are baked in **at build time**. Change one → rebuild.

---

## Final file map

```
web/
  BACKEND-public-endpoints.md     the hand-off for the backend developer
  LEARN-nextjs.md                 this file
  next.config.ts                  cacheComponents, partialPrefetching, turbopack root
  .env.example                    NEXT_PUBLIC_APP_URL, NEXT_PUBLIC_SITE_URL
  src/
    app/                          routes only: each page.tsx composes features
      layout.tsx                  header, footer, smooth scroll, site metadata
      page.tsx                    /            home
      drivers/page.tsx            /drivers
      safety/page.tsx             /safety
      faq/page.tsx                /faq
      contact/page.tsx            /contact     (Server Action form)
      rides/page.tsx              /rides       (search results, noindex)
      routes/[slug]/page.tsx      /routes/…    (8 prebuilt pages)
      routes/[slug]/opengraph-image.tsx
      not-found.tsx, error.tsx    404 and error pages
      sitemap.ts, robots.ts, opengraph-image.tsx, icon.svg, apple-icon.tsx
    components/                   shared UI: SiteHeader, SiteFooter, MobileMenu, NavLink, PageHero, SectionHeading,
                                  CallToAction, ContactPrompt, BentoCard, StepTimeline, DotGrid, motion.tsx
    components/ui/                shadcn
    constants/routes.ts           ROUTES, APP_URLS, NAV_LINKS, FOOTER_LINKS
    config/env.ts                 the one place env variables are read
    lib/                          utils (cn), animation (ENTER), shareImage
    features/
      home/                       Hero, HeroRideCard, HowItWorks, WhyPool (+ pictures), TwoWays
      drivers/                    DriverBenefits (+ pictures), DriverSteps
      safety/                     SafetyChecks, SafetyTips
      faq/                        api (schema, mock), faq.ts, FaqList, FaqCategoryNav, FaqJsonLd, tests
      popular-routes/             api, RouteRibbon, PopularRouteDetails, RouteRides, OtherRoutes, skeleton, tests
      ride-search/                api, rideSearch.ts, RideSearchForm, RideResults, RideMatches, skeleton, tests
      stats/                      api, StatsStrip, tests
      testimonials/               api, Testimonials, tests
      contact/                    api, contact.ts, actions.ts ('use server'), ContactForm, tests
      shared/rides/               publicRideSchema, PublicRideCard, rides.ts (formatPrice, formatDeparture), tests
```
