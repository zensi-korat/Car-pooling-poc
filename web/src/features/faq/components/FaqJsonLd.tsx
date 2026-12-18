import type { Faq } from '../api/faqSchema'

// Closed accordion answers aren't in the HTML, so search engines get every Q&A here (schema.org FAQPage).
export function FaqJsonLd({ faqs }: Readonly<{ faqs: Faq[] }>) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  }
  return (
    <script
      type="application/ld+json"
      // Admin-written text: escape `<` so an answer can never close this <script> and inject HTML.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
    />
  )
}
