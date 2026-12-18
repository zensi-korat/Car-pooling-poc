import { ArrowRight } from 'lucide-react'

import { GrowOnScroll } from '@/components/motion'
import { Button } from '@/components/ui/button'
import { APP_URLS } from '@/constants/routes'

type CallToActionProps = Readonly<{ title?: string; text?: string; label?: string; href?: string }>

// Without props: the general "create an account" box. Pages for one audience pass their own text and link.
export function CallToAction({
  title = 'Going somewhere soon?',
  text = 'Create a free account and find your first ride, or fill your empty seats.',
  label = 'Create a free account',
  href = APP_URLS.signup,
}: CallToActionProps) {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-24">
      <GrowOnScroll className="flex flex-col items-center gap-6 rounded-3xl bg-primary px-6 py-20 text-center text-primary-foreground">
        <h2 className="text-4xl font-bold tracking-tight text-balance sm:text-6xl">{title}</h2>
        <p className="max-w-md text-lg opacity-90">{text}</p>
        <Button asChild size="lg" variant="secondary">
          <a href={href}>
            {label}
            <ArrowRight data-icon="inline-end" />
          </a>
        </Button>
      </GrowOnScroll>
    </section>
  )
}
