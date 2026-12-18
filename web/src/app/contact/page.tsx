import { CircleHelp } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'

import { PageHero } from '@/components/PageHero'
import { ROUTES } from '@/constants/routes'
import { CONTACT_TOPIC_LABELS } from '@/features/contact/contact'
import { ContactForm } from '@/features/contact/components/ContactForm'

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Questions about a ride, driving with Pool or working with us? Send the Pool team a message.',
}

export default function ContactPage() {
  return (
    <main className="flex flex-1 flex-col">
      <PageHero
        eyebrow="Contact"
        title="Talk to the Pool team."
        text="A question about a ride, driving with Pool or working together? Send us a message."
      />
      <div className="mx-auto grid w-full max-w-6xl gap-12 px-4 py-24 lg:grid-cols-[1fr_1.6fr]">
        <div className="flex flex-col gap-8">
          <div className="flex flex-col gap-3">
            <h2 className="text-2xl font-semibold">We can help with</h2>
            <ul className="flex flex-col gap-2 text-lg text-muted-foreground">
              {Object.values(CONTACT_TOPIC_LABELS).map((label) => (
                <li key={label}>{label}</li>
              ))}
            </ul>
          </div>
          <Link
            href={ROUTES.faq}
            className="flex items-start gap-3 rounded-2xl bg-muted p-5 transition-colors hover:bg-secondary"
          >
            <CircleHelp className="mt-0.5 size-5 shrink-0 text-primary" />
            <span>
              <span className="font-semibold">Most answers are in the FAQ.</span>{' '}
              <span className="text-muted-foreground">Booking, prices, safety and driving, all in one place.</span>
            </span>
          </Link>
        </div>
        <ContactForm />
      </div>
    </main>
  )
}
