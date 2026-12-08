---
name: review-endpoint
description: >
  Read-only review of Pool's API integration code against the project rules: schemas, api() calls, query keys,
  hooks, mutations, role separation, routes and tests. Reports findings as 🔴/🟠/🟡 with file:line evidence and
  offers fixes. Use after integrating or optimizing an endpoint, or when the user says "review the endpoint",
  "check the API code", "does this follow our pattern", or "review my changes".
argument-hint: 'Optional: a module path (src/features/driver/rides) or file list. Default: the current git diff.'
user-invocable: true
allowed-tools: Read, Grep, Glob, Bash(git diff *), Bash(git status *), Bash(npm run check)
---

# Review endpoint code

Target: $ARGUMENTS

## Step 0: pick the files

- An argument was given → review those files or that module folder.
- No argument → `git diff --name-only` + `git status --short` (untracked files too). Keep only `src/**`.
- Also read the files the changed code depends on (its schema, `QUERY_KEYS`, the hook's api function) so each check
  can be proven.

## Step 1: run every check

Each finding needs **evidence**: `path:line` and the offending code. No evidence → no finding. A check that doesn't
apply to the files is skipped, not passed.

### 🔴 Breaks a project rule

| # | Check | How to find it |
|---|---|---|
| R1 | Query key array written in a hook | `queryKey: [` anywhere outside `src/constants/queryKeys.ts` |
| R2 | HTTP outside the API layer | `axios` / `fetch(` outside `src/services/api/` (allowed: `shared/places/api/placesApi.ts`); any `'/api/` string outside `api/*Api.ts` |
| R3 | `any` | `: any`, `as any`, `<any>` |
| R4 | Response type written by hand | an exported `type`/`interface` that mirrors a server response instead of `z.infer<typeof xSchema>` (params/body types are fine) |
| R5 | Cross-role import | a file under `features/<role>/` importing `@/features/<another role>/` (roles: admin, driver, rider) |
| R6 | Hard-coded route path | `'/…'` string in `to=`, `navigate(`, `path=`, `href=` instead of `ROUTES` / `generatePath` |
| R7 | Field used but missing from schema | a property read on a response object that its Zod schema doesn't list (Zod drops it, so it's always `undefined`) |

### 🟠 Likely bug or drift from the pattern

| # | Check | How to find it |
|---|---|---|
| O1 | `api()` without `schema` | an `api(` call with no `schema:` (allowed: endpoints with no response body, e.g. logout) |
| O2 | GET without `signal` | a GET request function with no `signal` param, or a `queryFn` that doesn't pass `({ signal })` |
| O3 | Paginated list without `keepPreviousData` | a `useQuery` whose key takes params (page/filters) and no `placeholderData: keepPreviousData` |
| O4 | Mutation doesn't refresh data | a `useMutation` that changes server data with no `onSettled` invalidation, or that misses a list showing the changed item (allowed: `useDownloadDocument`) |
| O5 | Mutation with cache work inside a component | a `useMutation` written in a component/page that invalidates or touches the cache (inline is fine for login/signup-style single calls) |
| O6 | Missing endpoint comment | an exported function in `api/*Api.ts` without the `// METHOD /path → …` line above it |
| O7 | Invented error message | a hard-coded error string where `getErrorMessage(error)` / `FormAlert` should show the server's message |
| O8 | Calendar day from `toISOString()` | `.toISOString().slice(0, 10)` or `.split('T')[0]` for a date (use `@/lib/dates`); a full timestamp sent to the server is fine |
| O9 | Form not on TanStack Form | `useState` holding field values, or a hand-made `submitted` flag |
| O10 | Schema built inside a function | `pageSchema(…)` / `z.array(…)` created inside a request function instead of at module level |

### 🟡 Worth tidying

| # | Check | How to find it |
|---|---|---|
| Y1 | Helper without a test | an exported function in `<module>.ts` or a form schema with no case in `__tests__/` |
| Y2 | Role has no `all` key | a role in `QUERY_KEYS` without `all: ['<role>']` |
| Y3 | No LEARN notes | a new endpoint or module with no `LEARN-*.md` entry |
| Y4 | Unknown URL value not ignored | a filter reader that passes a raw `params.get(…)` through instead of turning unknown values into `undefined` |
| Y5 | Teaching comments in components | comments explaining React basics in `.tsx` files (short *why* comments are fine) |

## Step 2: report

Start with one line: files reviewed, and counts per severity. Then one table per severity (skip empty ones):

```
### 🔴 Must fix
| # | Where | Problem | Fix |
|---|---|---|---|
| R1 | src/features/x/hooks/useX.ts:9 | `queryKey: ['x', id]` | add `x: (id: string) => ['driver', 'x', id]` to QUERY_KEYS and use it |
```

End with "Checks that passed:" listing the IDs that applied and found nothing, so the developer sees what was covered.

## Step 3: offer, don't fix

Ask which findings to fix (all 🔴 + 🟠 is the usual answer). Only edit after the developer says so, then run
`npm run check`. Never stage or commit.
