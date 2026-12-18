import type { Faq } from '../api/faqSchema'
import { FAQ_CATEGORY_LABELS, groupFaqsByCategory } from '../faq'

// Jump links to each category group of FaqList (their ids are the lowercase category).
export function FaqCategoryNav({ faqs }: Readonly<{ faqs: Faq[] }>) {
  return (
    <nav aria-label="FAQ categories" className="flex flex-col gap-1">
      <p className="px-3 pb-2 text-sm font-semibold tracking-widest text-muted-foreground uppercase">Topics</p>
      {groupFaqsByCategory(faqs).map(({ category, faqs: items }) => (
        <a
          key={category}
          href={`#${category.toLowerCase()}`}
          className="flex items-center justify-between rounded-xl px-3 py-2 font-medium transition-colors hover:bg-muted hover:text-primary"
        >
          {FAQ_CATEGORY_LABELS[category]}
          <span className="rounded-full bg-muted px-2 text-xs text-muted-foreground">{items.length}</span>
        </a>
      ))}
    </nav>
  )
}
