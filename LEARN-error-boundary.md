# React Error Boundary (a safety net for crashing pages)

1. [The problem](#1-the-problem)
2. [What an Error Boundary is](#2-what-an-error-boundary-is)
3. [Why a library (`react-error-boundary`)](#3-why-a-library)
4. [Our two pieces](#4-our-two-pieces)
5. [What it catches, and what it doesn't](#5-what-it-catches-and-what-it-doesnt)
6. [Where to put boundaries](#6-where-to-put-boundaries)
7. [Try it yourself](#7-try-it-yourself)

---

## 1. The problem

React draws the screen by calling your components. If **one** component throws an error while drawing, for
example:

```tsx
<span>{ride.vehicle.make}</span>   // vehicle is null for this ride → "Cannot read properties of null"
```

React can't know what the screen should look like, so it **removes the whole app**. The user sees a blank white
page: no sidebar, no way to navigate, only a reload helps.

---

## 2. What an Error Boundary is

A component you wrap around **part** of the app. If anything inside it crashes while drawing, the boundary
**catches** the error and shows a **fallback** (a replacement screen) instead of that part. Everything outside the
boundary keeps working.

```
DashboardLayout
├── Sidebar              ← outside the boundary: keeps working
└── ErrorBoundary
    └── <Outlet />       ← the current page. Crashes here show PageError instead
```

It works like a `try { … } catch { … }`, but for drawing components.

---

## 3. Why a library

React itself only lets you write an Error Boundary as a **class component** (the old way of writing components,
with `class X extends React.Component` and special methods). There's no hook for it. The small library
**`react-error-boundary`** writes that class once and gives us a normal component to use:

```tsx
<ErrorBoundary FallbackComponent={PageError} resetKeys={[pathname]}>
  <Outlet />
</ErrorBoundary>
```

It's the standard choice; even React's docs point to it.

---

## 4. Our two pieces

### `src/layouts/DashboardLayout.tsx`: where the net is

```tsx
export function DashboardLayout() {
  const { pathname } = useLocation()
  …
  <ErrorBoundary FallbackComponent={PageError} resetKeys={[pathname]}>
    <Outlet />
  </ErrorBoundary>
```

| Prop                            | Plain meaning                                                                                                   |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `FallbackComponent={PageError}` | "If something inside crashes, show this component instead."                                                     |
| `resetKeys={[pathname]}`        | "If any of these values change, forget the error and try drawing again." `pathname` is the current URL path (`/driver/rides`), so clicking another page in the sidebar clears the error box. |

`<Outlet />` is React Router's "the current page goes here". Wrapping it protects **every** page inside the
dashboard with one boundary.

### `src/components/PageError.tsx`: what the user sees

```tsx
export function PageError({ error, resetErrorBoundary }: Readonly<FallbackProps>) {
```

The library gives the fallback two props:

- `error`: what was thrown. Its type is `unknown` (anything can be thrown in JavaScript, even a string), so we check
  `error instanceof Error` before reading `.message`. That's our "no `any`, narrow `unknown`" rule.
- `resetErrorBoundary`: a function that says "try drawing the page again". The **Try again** button calls it.
  Useful when the problem was temporary.

It's a shadcn `Empty` box (warning icon, title, the error's message, a button), the same look as our other
"nothing here" states.

---

## 5. What it catches, and what it doesn't

| Situation                                                     | Caught? | What handles it instead                                                       |
| ------------------------------------------------------------- | ------- | ----------------------------------------------------------------------------- |
| A component throws **while drawing** (`null.make`, a bad `throw`) | ✅ Yes |                                                                               |
| A **request** fails (server down, 404, 409…)                  | ❌ No   | TanStack Query: `isError` / `error.message` → our `FormAlert`. Errors there are **expected**, so pages show them nicely. |
| An error inside a **click handler** (`onClick={() => …}`)     | ❌ No   | The handler itself (or a mutation's `error`). React isn't drawing at that moment. |
| An error in a `setTimeout` / `await` you wrote yourself       | ❌ No   | A `try/catch` in that code.                                                   |

So the boundary is for **unexpected bugs**, a last line of defence, not for normal "the server said no" errors.

---

## 6. Where to put boundaries

- **Around the page area** (what we did): one crashing page doesn't take the sidebar with it. This covers every
  logged-in page.
- **Not yet covered:** pages outside the dashboard (login, signup, verify phone). A crash there still gives a
  white screen. A second boundary around the whole app (in `App.tsx`) would cover them; we'll add it if we need it.
- **Smaller boundaries** (around one card or one widget) are possible too: if one card crashes, only that card
  shows the fallback. We don't need that now.

---

## 7. Try it yourself

1. Open `src/pages/driver/DriverRidesPage.tsx` and add this as the **first line inside** `DriverRidesPage()`:
   ```ts
   throw new Error('Test crash')
   ```
2. Open **My Rides**. Instead of a white screen you get **"Something went wrong on this page"** with
   _"Test crash"_, and the **sidebar still works**.
3. Click **My Vehicles** in the sidebar: that page works (`resetKeys` cleared the error).
4. Click **Try again** on My Rides: it crashes again, because the bug is still there. That's expected.
5. **Remove the line** when you're done.
6. Bonus: put the same `throw` inside a button's `onClick` instead. Nothing is caught (see section 5), and the
   error only shows up in the browser console.
