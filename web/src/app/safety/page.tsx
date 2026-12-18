import type { Metadata } from 'next'

import { ContactPrompt } from '@/components/ContactPrompt'
import { PageHero } from '@/components/PageHero'
import { SectionHeading } from '@/components/SectionHeading'
import { listFaqs } from '@/features/faq/api/faqApi'
import { FaqList } from '@/features/faq/components/FaqList'
import { SafetyChecks } from '@/features/safety/components/SafetyChecks'
import { SafetyTips } from '@/features/safety/components/SafetyTips'

export const metadata: Metadata = {
  title: 'Safety',
  description: 'How Pool verifies phones, vehicles and licences, and tips for safe car-pooling as a rider or driver.',
}

export default async function SafetyPage() {
  const safetyFaqs = (await listFaqs()).filter((faq) => faq.category === 'SAFETY')

  return (
    <main className="flex flex-1 flex-col">
      <PageHero
        eyebrow="Safety"
        title="Every ride starts with trust."
        text="Verified phones, checked cars and a record of every booking, so you know who you’re travelling with."
      />
      <SafetyChecks />
      <SafetyTips />
      <section className="mx-auto grid w-full max-w-6xl gap-12 px-4 pt-24 lg:grid-cols-[1fr_1.5fr]">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <SectionHeading eyebrow="Questions" title="Safety, answered." />
        </div>
        <FaqList faqs={safetyFaqs} />
      </section>
      <div className="mx-auto w-full max-w-6xl px-4 py-24">
        <ContactPrompt title="Something not right?" text="Tell us about it. We read every message." />
      </div>
    </main>
  )
}
