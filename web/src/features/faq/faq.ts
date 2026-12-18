import { faqCategorySchema, type Faq, type FaqCategory } from './api/faqSchema'

export const FAQ_CATEGORY_LABELS: Record<FaqCategory, string> = {
  GENERAL: 'General',
  RIDERS: 'Finding and booking a ride',
  DRIVERS: 'Driving with Pool',
  PAYMENTS: 'Prices',
  SAFETY: 'Safety',
}

export type FaqGroup = Readonly<{ category: FaqCategory; faqs: Faq[] }>

// Categories in the schema's order, each with its FAQs sorted by `order`. Empty categories are left out.
export function groupFaqsByCategory(faqs: Faq[]): FaqGroup[] {
  return faqCategorySchema.options
    .map((category) => ({
      category,
      faqs: faqs.filter((faq) => faq.category === category).sort((a, b) => a.order - b.order),
    }))
    .filter((group) => group.faqs.length > 0)
}
