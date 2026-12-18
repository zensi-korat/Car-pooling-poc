import { describe, expect, it } from 'vitest'

import { listFaqs } from '../api/faqApi'
import { faqSchema } from '../api/faqSchema'

// Shaped like one item of GET /api/public/faqs (BACKEND-public-endpoints.md, section 3).
const serverFaq = {
  id: 'faq-1',
  question: 'How do I find a ride?',
  answer: 'Enter where you start and where you are going.',
  category: 'RIDERS',
  order: 1,
}

describe('faqSchema', () => {
  it('a server item → parsed as it is', () => {
    expect(faqSchema.parse(serverFaq)).toEqual(serverFaq)
  })

  it('fields the schema does not list → dropped', () => {
    expect(faqSchema.parse({ ...serverFaq, published: true })).toEqual(serverFaq)
  })

  it.each([
    ['an unknown category', { ...serverFaq, category: 'PETS' }],
    ['a missing answer', { ...serverFaq, answer: undefined }],
    ['order as text', { ...serverFaq, order: '1' }],
  ])('%s → rejected', (_, item) => {
    expect(faqSchema.safeParse(item).success).toBe(false)
  })
})

describe('listFaqs', () => {
  it('the mock data → passes the schema (13 FAQs)', async () => {
    expect(await listFaqs()).toHaveLength(13)
  })
})
