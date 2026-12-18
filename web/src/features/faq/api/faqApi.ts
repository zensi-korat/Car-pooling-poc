import { z } from 'zod'

import { faqMock } from './faqMock'
import { faqSchema, type Faq } from './faqSchema'

const faqsSchema = z.array(faqSchema)

// GET /api/public/faqs → every published FAQ (a plain array). Not built on the backend yet: until then this checks
// the mock with the same schema, so swapping in the real fetch changes nothing for the pages.
export async function listFaqs(): Promise<Faq[]> {
  return faqsSchema.parse(faqMock)
}
