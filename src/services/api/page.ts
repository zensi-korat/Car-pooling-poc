import { z } from 'zod'

// Every paginated list answers { items, total, page, pageSize }.
// pageSchema(userSchema) checks the wrapper AND every row.
export function pageSchema<T extends z.ZodType>(itemSchema: T) {
  return z.object({
    items: z.array(itemSchema),
    total: z.number(), // rows matching the filters, across ALL pages
    page: z.number(),
    pageSize: z.number(),
  })
}

// Page<User> is still the plain type, for props and hooks.
export type Page<T> = {
  items: T[]
  total: number
  page: number
  pageSize: number
}

// For screens that need the whole list (tabs with counts, find-by-id): asks for page 1, 2, 3… until it has
// `total` rows. An empty page also stops it, so a row deleted mid-way can't make it loop forever.
//   fetchAllPages((page) => api('/api/rides/mine', { params: { page, pageSize: 50 }, schema }))
export async function fetchAllPages<T>(fetchPage: (page: number) => Promise<Page<T>>): Promise<T[]> {
  const rows: T[] = []
  for (let page = 1; ; page++) {
    const data = await fetchPage(page)
    rows.push(...data.items)
    if (data.items.length === 0 || rows.length >= data.total) return rows
  }
}
