---
name: gen-tests
description: >
  Write Vitest tests for Pool in the project's own style: module helpers (<module>.ts), form schemas,
  response schemas, stores and src/lib. Proposes the cases first, then writes __tests__/<file>.test.ts and runs it.
  Use when the user says "write tests", "add test cases", "generate tests", "cover this with tests",
  or a module has helpers without tests.
argument-hint: 'Optional: a module or file path (src/features/shared/vehicles). Default: files in the current git diff.'
user-invocable: true
allowed-tools: Read, Grep, Glob, Bash(git diff *), Bash(git status *), Bash(npx vitest run *), Bash(npm run check)
---

# Generate tests

Target: $ARGUMENTS

Follow `.claude/rules/tests.md`. The developer is learning: the list of cases is part of the lesson, so show it
before writing any test.

## Step 1: pick the files

- An argument → that file or module folder. No argument → changed files from `git diff --name-only` and
  `git status --short`.
- Keep what this project tests (only Vitest is installed, no Testing Library / jsdom):

| Kind | Example to copy |
|---|---|
| Module helpers: `features/**/<module>.ts` | `features/driver/rides/__tests__/rides.test.ts` |
| Form schemas: `*FormSchema`, `loginSchema` … in `api/*Schema.ts` | `features/auth/__tests__/authSchema.test.ts` |
| Response schemas in `api/*Schema.ts` | (new) parse a real-shaped sample |
| Stores, `src/lib/*`, `src/services/api/*` | `features/auth/__tests__/authStore.test.ts`, `services/api/__tests__/client.test.ts` |

- Skip hooks, components, pages and thin `api/*Api.ts` wrappers (`client.test.ts` already covers `api()`).
  If the user asks for those, say they need `@testing-library/react` + `jsdom` first and offer to set that up.

## Step 2: find the gaps

- Read the file and its existing `__tests__/` file (if any). List each exported function / schema and whether it is
  already tested.
- Read the types it uses (`z.infer` types from the schema) so test data matches the real server shape.

## Step 3: propose the cases (wait for OK)

Show one block per function, one line per case, `input → expected`:

```
readVehicleFilters
  ?status=PENDING           → { status: 'PENDING' }
  ?status=nonsense          → { status: undefined }   (unknown URL value ignored)
  no params                 → all undefined
```

Cover: the normal case, each branch, edges (empty, null, boundary dates/numbers), and unknown input. For form schemas:
each field's first error message, trimming, valid/invalid lists. For response schemas: a valid sample parses, a
missing required field fails, nullable fields accept `null`, an unknown enum value fails.

Ask: "Write these?" Then continue only after the developer agrees (they may add or drop cases).

## Step 4: write

- File: `__tests__/<module>.test.ts` next to the code (add to it if it exists; don't reorder existing tests).
- `import { describe, expect, it } from 'vitest'`; import the code with a relative path (`../vehicles`), types with `@/`.
- A factory per data type, typed with the `z.infer` type, with `overrides`:
  `function vehicle(overrides: Partial<Vehicle>): Vehicle { return { id: 'v1', …, ...overrides } }`.
- One `describe` per function; `it` names as `input → result`; `it.each` for value lists.
- Dates: pass a fixed `now`; UTC strings with an IST comment (`'2026-11-20T04:00:00.000Z', // 20 Nov, 9:30 am IST`).
- No real network: `vi.stubGlobal('fetch', …)` like `client.test.ts`.
- Prettier style (no semicolons, single quotes, width 120). No teaching comments; a short *why* comment is fine.

## Step 5: run

1. `npx vitest run <the test file>`.
2. **A failing test: stop and report it.** Show expected vs actual and say whether the code or the case looks wrong.
   Never change an expected value just to make it pass.
3. When it passes: `npm run check`.
4. Sum up: file written, number of cases, anything left untested and why. Don't stage or commit.
