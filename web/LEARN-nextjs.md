# Learning Next.js by building Pool's marketing site

Plan: 10 steps, each one teaches a set of Next.js ideas and ends with a working site.
Read the matching chapters of the official course alongside: https://nextjs.org/learn/dashboard-app

This project uses **Next.js 16.5**. It is newer than most tutorials, so when something looks different, the
docs bundled at `node_modules/next/dist/docs/` match the installed version exactly.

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
We'll meet the other symbols (`●` SSG with params, `ƒ` dynamic) in steps 6 and 8.

### `next.config.ts`

`cacheComponents: true` turns on Next.js 16's caching model (`'use cache'`). We'll use it on purpose in step 8.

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
