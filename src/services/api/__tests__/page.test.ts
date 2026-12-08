import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../ApiError'
import { fetchAllPages, type Page } from '../page'

// A fake server: `pages[0]` answers page 1, `pages[1]` page 2… with the given total.
function fakeServer(total: number, pages: number[][]) {
  return vi.fn((page: number): Promise<Page<number>> =>
    Promise.resolve({ items: pages[page - 1] ?? [], total, page, pageSize: 50 }),
  )
}

describe('fetchAllPages()', () => {
  it('everything fits on page 1 → one request', async () => {
    const fetchPage = fakeServer(2, [[1, 2]])
    await expect(fetchAllPages(fetchPage)).resolves.toEqual([1, 2])
    expect(fetchPage).toHaveBeenCalledTimes(1)
  })

  it('3 pages → asks for 1, 2, 3 and joins the rows in order', async () => {
    const fetchPage = fakeServer(5, [[1, 2], [3, 4], [5]])
    await expect(fetchAllPages(fetchPage)).resolves.toEqual([1, 2, 3, 4, 5])
    expect(fetchPage.mock.calls.map(([page]) => page)).toEqual([1, 2, 3])
  })

  it('empty list → [] after one request', async () => {
    const fetchPage = fakeServer(0, [])
    await expect(fetchAllPages(fetchPage)).resolves.toEqual([])
    expect(fetchPage).toHaveBeenCalledTimes(1)
  })

  it('a row deleted mid-way (total never reached) → stops at the empty page', async () => {
    const fetchPage = fakeServer(5, [
      [1, 2],
      [3, 4],
    ])
    await expect(fetchAllPages(fetchPage)).resolves.toEqual([1, 2, 3, 4])
    expect(fetchPage).toHaveBeenCalledTimes(3)
  })

  it('a page fails → the error reaches the caller', async () => {
    const error = new ApiError(400, 'ValidationError', 'Invalid page or pageSize')
    const fetchPage = vi.fn((page: number) =>
      page === 1 ? Promise.resolve({ items: [1], total: 2, page, pageSize: 1 }) : Promise.reject(error),
    )
    await expect(fetchAllPages(fetchPage)).rejects.toBe(error)
  })
})
