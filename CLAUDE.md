# Pool: car-pooling web app

A learn-while-building project. The developer is new to React. Explanations matter as much as the code.
Reference project for patterns and standards: `~/Bear REPOS/bear-portal-new` (compare with it when unsure).

## Git: hands off

- **Never run a git command that changes anything**: no `commit`, `add`, `rm`, `mv`, `checkout`, `switch`,
  `branch`, `stash`, `reset`, `restore`, `merge`, `rebase`, `cherry-pick`, `tag`, `push`, `pull`.
  The developer does all of these themselves.
- Read-only commands are fine: `git status`, `git diff`, `git log`, `git show`.
- To move or rename files, use plain `mv`. Git will see the rename when the developer stages it.

## How to work with the developer

- Explain every action **before** doing it, in plain, simple words. Work in small steps.
- Build the simplest working version. Offer refinements, but don't build them unasked.
- **Don't over-engineer.** No helper, wrapper, map, file or folder until it's actually needed (used in a second
  place, or the code is hard to read without it). Inline a one-line check instead of a helper + test.
- No teaching comments in components. Explanations go in the chat and the `LEARN*.md` files.
  Short comments that explain *why* (a server rule, a gotcha) are fine.
- Show the server's own error messages (`getErrorMessage`, `FormAlert`), not invented ones.
- Install packages with `npx -y npm@11 install <pkg>`.
- Never stop or restart the developer's `npm run dev`.
- Config and env values go in `.env` (read through `src/config/env.ts`).

## Stack

Vite, React 19, TypeScript, Tailwind v4, shadcn/ui (radix-nova, lucide icons), axios, React Router,
TanStack Query v5, Zod v4, Vitest, oxlint, Prettier, Husky + lint-staged.
Backend: https://ride-sharing-poc-76s7.onrender.com through the Vite proxy (`/api/...`), httpOnly cookie auth.

## Commands

- `npm run check`: typecheck + lint + format check + tests. **Run it before saying a task is done.**
- `npm run build`, `npm test`, `npm run lint`, `npm run format`.

## Folder structure

```
src/
  features/
    auth/                  login, signup, session (shared by every role)
    admin/<module>/        admin-only modules: users, rides, vehicles, audit-log
    driver/<module>/       driver-only modules (coming next)
    rider/<module>/        rider-only modules (coming next)
    shared/<module>/       domain pieces used by MORE than one role (create it when that first happens)
  pages/
    admin/                 Admin*Page.tsx
    driver/  rider/        one folder per role; public/auth pages stay in pages/
  components/              shared UI: page.tsx (PageHeader, ListTable, TwoLines…), route.tsx (RouteLine, BookedStretch),
                           badges.tsx, form.tsx, DateRangeFilter
  components/ui/           shadcn components (generated: don't hand-edit unless needed)
  hooks/                   shared hooks: useListParams, useDebouncedValue…
  lib/                     shared helpers: filters, dates, pagination, text, queryClient
  stores/                  Zustand stores (themeStore.ts): client state many far-apart components share
  constants/               routes.ts (ROUTES: every page path) and queryKeys.ts (QUERY_KEYS: every query key)
  services/api/            the HTTP client: api(), ApiError, getErrorMessage, pageSchema/Page
  routes/                  AppRoutes + guards (`<RoleRoute role="DRIVER" />` for role pages)
  layouts/                 DashboardLayout (sidebar NAV_ITEMS, each with an optional `role`)
```

`zustand-practice/`, `zustand-chat/` and `redux-chat/` (repo root) are separate learning sandboxes (each has its own package.json;
run `npm run dev` inside it). They are not part of the app: never import from them.

`web/` is the **Next.js 16 marketing site** (public, pre-login pages; its own package.json, run commands inside it).
Plan and notes: `web/LEARN-nextjs.md`. Log in / Sign up link to this Vite app. Same style rules as above (shadcn,
Tailwind tokens, Prettier, oxlint); before writing Next.js code, check `web/node_modules/next/dist/docs/` since
APIs changed in v16. Run `npm run check` inside `web/` before saying a step is done. Never import between `web/` and `src/`.
`web/src` follows the same module layout as the app (`features/<module>/api|components`, `<module>.ts`, `__tests__/`,
`constants/routes.ts`, PascalCase component files); content pages fetch with `await` in Server Components, not TanStack Query.
Forms that send data use a Server Action (`features/<module>/actions.ts`, `'use server'`) + `useActionState`; URL-driven
search uses `next/form` + `searchParams` read inside `<Suspense>`. Backend hand-off: `web/BACKEND-public-endpoints.md`.

Every module has the same inside:

```
<module>/
  api/<module>Schema.ts    Zod schemas + types (z.infer), and request param types
  api/<module>Api.ts       the request functions; nothing else calls URLs
  components/              the module's UI (PascalCase .tsx files)
  hooks/                   TanStack Query hooks (useXxx.ts)
  <module>.ts              the module's helpers (filters, rules), one file named after it, e.g. rides/rides.ts
  __tests__/<module>.test.ts
```

No `lib/` folder per module: a module's helpers go in its one `<module>.ts` file (only when it has helpers).

### Rules for keeping roles separate

- A module imports only from **itself** or from **shared places** (`@/components`, `@/hooks`, `@/lib`,
  `@/constants`, `@/services/api`, `@/features/auth`, `@/features/shared`).
- **Never import from another role's folder** (driver → admin, admin → rider, …). If two roles need the same
  thing (e.g. the base `rideSchema`), move it to `features/shared/<module>/` and import from there in both.
- Admin modules call `/api/admin/*` endpoints. Role pages sit behind `RoleRoute`, and sidebar
  items are flagged per role.
- Inside a module, use relative imports (`../api/…`). Between folders, use the `@/` alias.

## Area rules and skills (in `.claude/`)

These load automatically when Claude works on matching files, so each rule is written once, there:

| Area | Rule file |
| --- | --- |
| Schemas and request functions (`features/**/api/`, `services/api/`): Zod, `api()`, comment line per endpoint | `.claude/rules/api.md` |
| Query and mutation hooks, `QUERY_KEYS` | `.claude/rules/hooks.md` |
| Forms (TanStack Form) | `.claude/rules/forms.md` |
| Tests (`__tests__/`) | `.claude/rules/tests.md` |

Skills: `/integrate-endpoint` (add or change an endpoint end to end), `/review-endpoint` (check a diff or module
against these rules), `/gen-tests` (write Vitest tests in this project's style).

## Client state (Zustand)

- Choose in order: server data → TanStack Query; one component → `useState`; page/filters → URL; form input →
  TanStack Form; shared by far-apart components → a Zustand store.
- App-wide stores go in `src/stores/` (`themeStore.ts`); a module's own store goes in its folder
  (`features/auth/authStore.ts`). Hooks (`useNavigate`) stay out of stores: wrap them in a hook (`useLogout`).
- Always read with a selector: `useThemeStore((state) => state.theme)`, never `useThemeStore()` alone.
- Derived values are selector functions (`selectResolvedTheme`), not stored fields. Change state only through `set`.
- Wrap every store in `devtools(…, { name })` (outermost, around `persist`) and name every change:
  `set({ … }, false, 'auth/login')`. It is off in production by default.

## Routes

- Every page path lives only in `@/constants/routes` (`ROUTES.driver.rides`). Never write a `'/…'` path string
  in `path=`, `to=` or `navigate()`. Paths with params: `generatePath(ROUTES.driver.editRide, { id })`.

## Lists, filters and the URL

- Page, page size and filters live in the URL via `useListParams(readXxxFilters)`. Defaults are kept out of the URL.
- Each module's `<module>.ts` reads its filters **safely**: unknown values become `undefined`
  (use `readSearch` and `readDateRange` from `@/lib/filters`).
- Tables use the shared `ListTable` (skeleton / empty / rows + footer slot) and `TwoLines`.
- Dates: local-day helpers in `@/lib/dates` (never `toISOString()` for a calendar day). Display with
  `Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata' })`, and money with `Intl.NumberFormat` INR.

## UI: always shadcn + Tailwind

- Every status badge (and its colours) lives in `src/components/badges.tsx`; add new ones there.
- Use shadcn components for all UI (`Button`, `Select`, `Dialog`, `Table`, `Badge`, `Skeleton`, `Calendar`, …).
  Add missing ones with `npx shadcn@latest add <name>`. No raw HTML controls when a shadcn one exists.
- Style only with Tailwind classes. No inline `style`, no CSS files besides `src/index.css` theme tokens.
- Semantic tokens (`bg-card`, `text-muted-foreground`, `border`); raw colours only inside variant or tone maps (`TONES`).
- `flex`/`grid` + `gap-*` (never `space-x/y-*`); `size-*` for equal width and height; `truncate`; `cn()` for conditional classes.
- Icons in buttons: `data-icon="inline-start|inline-end"`, no size classes. A loading button = `Loader2` spinner + `disabled`.
- `SelectItem` inside `SelectGroup`; dialogs always have a `DialogTitle`.
- Follow the project's `shadcn` skill (`.claude/skills/shadcn`) for everything visual.

## React and TypeScript style

- Props: `type XProps = Readonly<{ … }>`.
- Static config (headings, tone maps, option lists) goes **outside** components.
- Group small related components in one file. Keep pages thin: hooks + feature components.
- `Record<Union, X>` for exhaustive maps; `Record<string, X>` + `??` fallback when the server may add values.
- No `any`; use `unknown` and narrow it.
- Pure functions (in `src/lib/` or a module's `<module>.ts`) get Vitest tests in `__tests__/` next to them.
- Match the surrounding code: Prettier (no semicolons, single quotes, width 120), oxlint clean.
