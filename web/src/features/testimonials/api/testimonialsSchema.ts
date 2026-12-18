import { z } from 'zod'

export const testimonialRoleSchema = z.enum(['RIDER', 'DRIVER'])

export const testimonialSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: testimonialRoleSchema,
  city: z.string().nullable(),
  quote: z.string(),
  order: z.number(),
})

export type TestimonialRole = z.infer<typeof testimonialRoleSchema>
export type Testimonial = z.infer<typeof testimonialSchema>
