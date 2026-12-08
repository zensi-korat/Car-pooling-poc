---
name: integrate-endpoint
description: >
  Add, change or optimize a backend endpoint in Pool end to end: Zod schema, api() request function,
  QUERY_KEYS entry, TanStack Query hook, UI wiring, helper tests, LEARN notes and npm run check.
  Use whenever the user says "integrate", "connect", "wire up" or "hook up" an endpoint or API,
  names one like "GET /api/rides/mine", or asks to optimize how an existing endpoint is called.
argument-hint: 'METHOD /api/path, plus the role and module (e.g. "GET /api/bookings/mine, rider/bookings")'
user-invocable: true
---

# Integrate an endpoint

Endpoint request: $ARGUMENTS

The rules for each layer are in `.claude/rules/api.md`, `hooks.md`, `forms.md` and `tests.md`; follow them.
This skill is the **order** to do things in. The developer is learning React: before each phase, say in plain
words what you are about to do and why, then do one phase at a time.

## Phase 0: ask and check (no code yet)

Ask only what you can't find in the code:

1. **Role and module**: admin / driver / rider / shared, and which `<module>` (new or existing). If two roles will
   use it, it goes in `features/shared/<module>/`.
2. **Kind**: paginated list, plain array, single item (detail), or mutation (POST / PATCH / DELETE)?
3. **Real response**: ask the developer to paste one from the browser DevTools → Network tab (the cookie auth makes
   curl awkward). Build the schema from that, **not** from Swagger's example. Ask for an error response too if
   they can trigger one.
4. **Error codes**: which statuses the endpoint can return and what each means (from Swagger text or the backend).

Then check what already exists, so nothing gets written twice:

- `features/shared/*/api/*Schema.ts` and the module's own schema file: is the item schema already there?
- `src/constants/queryKeys.ts`: is there a key to reuse or extend?
- Does the module already have a `<module>.ts` helper file and `__tests__/`?

Write a short plan (files to create or change, one line each) and wait for the developer's OK.

## Phase 1: schema (`api/<module>Schema.ts`)

- Response → Zod schema; type with `z.infer`. Extend a shared base instead of copying it
  (`adminRideSchema = rideSchema.extend({ … })`).
- Every field you will use is in the schema (Zod drops the rest). Nullable fields → `.nullable()`; enums → `z.enum`.
- Params / body → plain `type` (we build them, nothing to check at runtime).
- Form input → a separate `xFormSchema` in the same file (trim, required messages).

## Phase 2: request function (`api/<module>Api.ts`)

- Comment line first: `// METHOD /path → what comes back. 4xx meaning, 4xx meaning.`
- `api(path, { method, params, body, signal, schema })`. GETs take and pass `signal?: AbortSignal`.
- List schemas (`pageSchema(item)` or `z.array(item)`) are built once at module level.
- Reference: `src/features/driver/rides/api/ridesApi.ts`.

## Phase 3: query key (`src/constants/queryKeys.ts`)

- Role first. Fixed key for one list (`['driver', 'vehicles']`); a function when params change the result
  (`(params: unknown) => ['admin', 'users', params]`). A child resource sits under its parent
  (`['driver', 'rides', rideId, 'bookings']`) so invalidating the parent covers it.
- Mutations don't get a key; they invalidate existing ones.

## Phase 4: hook (`hooks/useXxx.ts`)

- Query: `queryKey` from `QUERY_KEYS`, `queryFn: ({ signal }) => fn(params, signal)`; paginated list →
  `placeholderData: keepPreviousData`; wait-for-input → `skipToken`. Reference: `admin/users/hooks/useAdminUsers.ts`,
  `rider/rides/hooks/useSearchRides.ts`.
- Mutation: own hook, `onSettled` invalidates every key whose data changed (think: which lists show this item?).
  Reference: `driver/rides/hooks/useCancelRide.ts`.

## Phase 5: UI

- Pages stay thin (`src/pages/<role>/…Page.tsx`): hooks + feature components. New page → path in `ROUTES`, route behind
  `RoleRoute`, sidebar item in `NAV_ITEMS` with its `role`.
- Lists: `useListParams(readXxxFilters)`, `ListTable` (skeleton on `isPlaceholderData`), `TwoLines`,
  `TablePagination`. Reference: `pages/admin/AdminUsersPage.tsx`.
- Forms: TanStack Form (see `rules/forms.md`). Reference: `driver/rides/components/RideForm.tsx`.
- Errors: `FormAlert` + `getErrorMessage(error)`, the server's own message. Loading button: `Loader2` + `disabled`.
- New status → a badge in `src/components/badges.tsx`. Follow the `shadcn` skill for everything visual.

## Phase 6: helpers and tests

- Filter readers, rules and body/form mappers go in the module's one `<module>.ts` (only if there are any).
  URL readers turn unknown values into `undefined` (`readSearch`, `readDateRange`, `xSchema.options.find`).
- Run the `/gen-tests` skill on the module for every new pure function and form schema.

## Phase 7: explain

- Add or update a `LEARN-<topic>.md` (what we built, why, which files, what to look at) and its row in `LEARN.md`.
  Explanations go there and in the chat, not as comments in components.

## Phase 8: verify

1. `npm run check` (typecheck + lint + format + tests) must pass. Fix what it reports.
2. Run the `/review-endpoint` checklist on the changed files and fix every 🔴 and 🟠.
3. Tell the developer how to try it in the running app (their `npm run dev`; never restart it).
4. Don't stage or commit: the developer does git.
