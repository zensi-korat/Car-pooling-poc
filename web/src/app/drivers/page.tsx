import { ArrowRight } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'

import { CallToAction } from '@/components/CallToAction'
import { PageHero } from '@/components/PageHero'
import { SectionHeading } from '@/components/SectionHeading'
import { Button } from '@/components/ui/button'
import { APP_URLS, ROUTES } from '@/constants/routes'
import { DriverBenefits } from '@/features/drivers/components/DriverBenefits'
import { DriverSteps } from '@/features/drivers/components/DriverSteps'
import { listFaqs } from '@/features/faq/api/faqApi'
import { FaqList } from '@/features/faq/components/FaqList'

export const metadata: Metadata = {
  title: 'For drivers',
  description:
    'Offer the empty seats on trips you already make. Choose your route, stops and price, and cover your fuel costs.',
}

export default async function DriversPage() {
  const driverFaqs = (await listFaqs()).filter((faq) => faq.category === 'DRIVERS')

  return (
    <main className="flex flex-1 flex-col">
      <PageHero
        eyebrow="For drivers"
        title="Your empty seats can pay for the trip."
        text="Driving somewhere anyway? Offer your free seats to people going the same way and share the cost."
      />
      <DriverBenefits />
      <DriverSteps />
      <section className="mx-auto grid w-full max-w-6xl gap-12 px-4 py-24 lg:grid-cols-[1fr_1.5fr]">
        <div className="flex flex-col items-start gap-8 lg:sticky lg:top-32 lg:self-start">
          <SectionHeading eyebrow="Questions" title="Good to know before you drive." />
          <Button asChild variant="outline" size="lg">
            <Link href={ROUTES.faq}>
              All questions
              <ArrowRight data-icon="inline-end" />
            </Link>
          </Button>
        </div>
        <FaqList faqs={driverFaqs} />
      </section>
      <CallToAction
        title="Ready to fill your seats?"
        text="Add your vehicle today. Once our team approves it, you can post your first ride."
        label="Offer a ride"
        href={APP_URLS.offerRide}
      />
    </main>
  )
}
