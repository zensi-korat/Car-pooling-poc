---
paths:
  - 'src/**/__tests__/**/*.ts'
  - 'src/**/*.test.ts'
  - 'src/**/*.test.tsx'
---

# Tests (Vitest)

- What gets tests: pure functions (`src/lib/*`, each module's `<module>.ts`), form schemas, response schemas,
  stores and `services/api`. Hooks and components are not tested (no Testing Library / jsdom installed).
- Where: `__tests__/<file>.test.ts` next to the file under test (`driver/rides/__tests__/rides.test.ts`).
- Shape: one `describe` per function; test names say input → result (`'empty fields → "required" for both'`);
  `it.each` for lists of valid / invalid values.
- Test data: a small factory with overrides, typed with the module's `z.infer` type, close to a real server response:
  `function ride(overrides: Partial<Ride>): Ride { return { id: '1', …, ...overrides } }`.
- Dates: pass a fixed `now` into the function instead of mocking the clock; put a short IST comment next to each
  UTC timestamp (`'2026-11-20T04:00:00.000Z', // 20 Nov, 9:30 am IST`).
- Form schema errors: check the first message per field, the text the user actually sees
  (see `errorsOf` in `auth/__tests__/authSchema.test.ts`).
- Network: no real backend. Fake `fetch` with `vi.stubGlobal` (see `services/api/__tests__/client.test.ts`).
- A failing test is a possible bug in the code. Never change the expected value just to make it pass; report it.
