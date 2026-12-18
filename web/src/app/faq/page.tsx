import type { Metadata } from 'next'

import { CallToAction } from '@/components/CallToAction'
import { ContactPrompt } from '@/components/ContactPrompt'
import { PageHero } from '@/components/PageHero'
import { listFaqs } from '@/features/faq/api/faqApi'
import { FaqCategoryNav } from '@/features/faq/components/FaqCategoryNav'
import { FaqJsonLd } from '@/features/faq/components/FaqJsonLd'
import { FaqList } from '@/features/faq/components/FaqList'

export const metadata: Metadata = {
  title: 'FAQ',
  description: 'Answers about finding and booking rides, prices, safety and driving with Pool.',
}

export default async function FaqPage() {
  const faqs = await listFaqs()

  return (
    <main className="flex flex-1 flex-col">
      <FaqJsonLd faqs={faqs} />
      <PageHero
        eyebrow="FAQ"
        title="Questions, answered."
        text="Everything about booking a seat, prices, safety and offering rides with Pool."
      />
      <div className="mx-auto grid w-full max-w-6xl gap-12 px-4 py-24 lg:grid-cols-[14rem_1fr]">
        <div className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
          <FaqCategoryNav faqs={faqs} />
        </div>
        <div className="flex flex-col gap-16">
          <FaqList faqs={faqs} />
          <ContactPrompt />
        </div>
      </div>
      <CallToAction />
    </main>
  )
}
