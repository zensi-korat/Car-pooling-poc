import { z } from 'zod'

export const contactTopicSchema = z.enum(['SUPPORT', 'DRIVER', 'PARTNERSHIP', 'OTHER'], { error: 'Choose a topic' })

// The contact form, checked on the server by the Server Action. Same limits as POST /api/public/contact.
export const contactMessageSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name').max(100, 'Keep your name under 100 characters'),
  email: z.email('Enter a valid email address'),
  // Spaces are allowed while typing ("+91 98000 00000") and removed before the check.
  phone: z
    .string()
    .transform((phone) => phone.replace(/\s/g, ''))
    .pipe(z.string().regex(/^(\+?\d{10,13})?$/, 'Enter a phone number like +919800000000'))
    .transform((phone) => phone || undefined),
  topic: contactTopicSchema,
  message: z
    .string()
    .trim()
    .min(10, 'Write at least 10 characters')
    .max(2000, 'Keep your message under 2000 characters'),
})

export const contactCreatedSchema = z.object({ id: z.string() })

export type ContactTopic = z.infer<typeof contactTopicSchema>
export type ContactMessage = z.output<typeof contactMessageSchema>
export type ContactCreated = z.infer<typeof contactCreatedSchema>
