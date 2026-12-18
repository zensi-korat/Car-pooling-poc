import { z } from 'zod'

// The backend's fixed list (BACKEND-public-endpoints.md, section 3). Its order is the order on the page.
export const faqCategorySchema = z.enum(['GENERAL', 'RIDERS', 'DRIVERS', 'PAYMENTS', 'SAFETY'])
export type FaqCategory = z.infer<typeof faqCategorySchema>

// One item of GET /api/public/faqs. Only published FAQs are sent, so there's no `published` field.
export const faqSchema = z.object({
  id: z.string(),
  question: z.string(),
  answer: z.string(), // plain text, line breaks kept
  category: faqCategorySchema,
  order: z.number(), // position inside its category, lowest first
})
export type Faq = z.infer<typeof faqSchema>
