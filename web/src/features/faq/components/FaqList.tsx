import { Reveal } from '@/components/motion'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'

import type { Faq } from '../api/faqSchema'
import { FAQ_CATEGORY_LABELS, groupFaqsByCategory } from '../faq'

export function FaqList({ faqs }: Readonly<{ faqs: Faq[] }>) {
  return (
    <div className="flex flex-col gap-16">
      {groupFaqsByCategory(faqs).map(({ category, faqs: items }) => (
        <section key={category} id={category.toLowerCase()} className="scroll-mt-24">
          <Reveal className="flex flex-col gap-4">
            <h2 className="text-2xl font-bold tracking-tight">{FAQ_CATEGORY_LABELS[category]}</h2>
            <Accordion type="single" collapsible className="gap-3">
              {items.map((faq) => (
                <AccordionItem
                  key={faq.id}
                  value={faq.id}
                  className="rounded-2xl border bg-card px-5 transition-shadow not-last:border-b hover:shadow-md data-open:border-primary/40 data-open:shadow-md"
                >
                  <AccordionTrigger className="py-5 text-base font-semibold hover:no-underline">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="pb-5 text-base whitespace-pre-line text-muted-foreground">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Reveal>
        </section>
      ))}
    </div>
  )
}
