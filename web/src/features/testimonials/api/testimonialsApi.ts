import { z } from 'zod'

import { testimonialsMock } from './testimonialsMock'
import { testimonialSchema, type Testimonial } from './testimonialsSchema'

const testimonialsSchema = z.array(testimonialSchema)

// GET /api/public/testimonials → published testimonials sorted by `order` (a plain array). Not built on the backend
// yet: until then this checks the mock with the same schema.
export async function listTestimonials(): Promise<Testimonial[]> {
  return testimonialsSchema.parse(testimonialsMock)
}
