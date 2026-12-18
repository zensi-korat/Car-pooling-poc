import { describe, expect, it } from 'vitest'

import type { Faq } from '../api/faqSchema'
import { groupFaqsByCategory } from '../faq'

function faq(overrides: Partial<Faq>): Faq {
  return {
    id: 'faq-1',
    question: 'What is Pool?',
    answer: 'A car-pooling service.',
    category: 'GENERAL',
    order: 1,
    ...overrides,
  }
}

const idsOf = (faqs: Faq[]) => faqs.map((item) => item.id)

describe('groupFaqsByCategory', () => {
  it('no FAQs → no groups', () => {
    expect(groupFaqsByCategory([])).toEqual([])
  })

  it('groups follow the category order, not the order they arrive in', () => {
    const groups = groupFaqsByCategory([faq({ id: 'safety', category: 'SAFETY' }), faq({ id: 'general' })])
    expect(groups.map((group) => group.category)).toEqual(['GENERAL', 'SAFETY'])
  })

  it('inside a group, FAQs are sorted by `order`, lowest first', () => {
    const [group] = groupFaqsByCategory([
      faq({ id: 'third', order: 3 }),
      faq({ id: 'first', order: 1 }),
      faq({ id: 'second', order: 2 }),
    ])
    expect(idsOf(group.faqs)).toEqual(['first', 'second', 'third'])
  })

  it('categories without FAQs are left out', () => {
    const groups = groupFaqsByCategory([faq({ category: 'DRIVERS' })])
    expect(groups.map((group) => group.category)).toEqual(['DRIVERS'])
  })
})
