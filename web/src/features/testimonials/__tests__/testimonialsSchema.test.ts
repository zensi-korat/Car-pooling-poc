import { describe, expect, it } from 'vitest'

import { listTestimonials } from '../api/testimonialsApi'
import { testimonialSchema } from '../api/testimonialsSchema'

// Shaped like one item of GET /api/public/testimonials (BACKEND-public-endpoints.md, section 6).
const serverTestimonial = {
  id: 't-1',
  name: 'Asha P.',
  role: 'RIDER',
  city: 'Vadodara',
  quote: 'Cheaper than the bus.',
  order: 1,
}

describe('testimonialSchema', () => {
  it('a server item → parsed as it is', () => {
    expect(testimonialSchema.parse(serverTestimonial)).toEqual(serverTestimonial)
  })

  it('no city → null is accepted', () => {
    expect(testimonialSchema.parse({ ...serverTestimonial, city: null }).city).toBeNull()
  })

  it.each([
    ['an unknown role', { ...serverTestimonial, role: 'ADMIN' }],
    ['a missing quote', { ...serverTestimonial, quote: undefined }],
  ])('%s → rejected', (_, item) => {
    expect(testimonialSchema.safeParse(item).success).toBe(false)
  })
})

describe('listTestimonials', () => {
  it('the mock data → passes the schema (6 testimonials)', async () => {
    expect(await listTestimonials()).toHaveLength(6)
  })
})
