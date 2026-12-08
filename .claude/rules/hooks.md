---
paths:
  - 'src/features/**/hooks/**/*.ts'
  - 'src/hooks/**/*.ts'
  - 'src/constants/queryKeys.ts'
---

# Data fetching (TanStack Query)

- One hook per file: `hooks/useXxx.ts`. Hooks call the module's `api/<module>Api.ts` functions, never a URL.
- Query keys live only in `@/constants/queryKeys` (`QUERY_KEYS.admin.users(params)`). Never write a key array in
  a hook.
- Keys start with the role, so `invalidateQueries({ queryKey: QUERY_KEYS.admin.all })` refreshes them all. A key that
  depends on params is a function: `users: (params: unknown) => ['admin', 'users', params]`.
- Pass TanStack's `signal` to the request: `queryFn: ({ signal }) => listUsers(params, signal)`.
- Paginated lists use `placeholderData: keepPreviousData`, and the page shows the skeleton on `isPlaceholderData`.
- A query that must wait for input uses `skipToken`, not `enabled` + `!`.

```ts
export function useAdminUsers(params: ListUsersParams) {
  return useQuery({
    queryKey: QUERY_KEYS.admin.users(params),
    queryFn: ({ signal }) => listUsers(params, signal),
    placeholderData: keepPreviousData,
  })
}
```

## Mutations

- Each mutation lives in its own hook (`useCancelRide`) and invalidates the affected keys in `onSettled`
  (runs on success and on error, so the screen never shows stale data).
- Several arguments → one object: `mutationFn: ({ id, body }: { id: string; body: RideBody }) => updateRide(id, body)`.
- A mutation that only calls one function and touches no cache (login, signup) is written inline in the component:
  `useMutation({ mutationFn: … })`.
- Close dialogs or reset forms with the **per-call** `onSuccess`: `mutate(id, { onSuccess: () => setOpen(false) })`.
- Show the server's message on error: `getErrorMessage(mutation.error)` in a `FormAlert`.

```ts
export function useCancelRide() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: cancelRide,
    onSettled: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.driver.rides }),
  })
}
```

Known exception: `useDownloadDocument` uses `onSuccess` to open the file; it changes no server data.
