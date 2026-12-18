import { ArrowRight, MessageCircle } from 'lucide-react'
import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { ROUTES } from '@/constants/routes'

type ContactPromptProps = Readonly<{ title?: string; text?: string }>

export function ContactPrompt({
  title = 'Still have a question?',
  text = 'Write to the Pool team and we’ll get back to you by email.',
}: ContactPromptProps) {
  return (
    <div className="flex flex-col items-start gap-6 rounded-3xl bg-foreground p-8 text-background sm:flex-row sm:items-center sm:justify-between sm:p-10">
      <div className="flex items-start gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <MessageCircle className="size-6" />
        </span>
        <div className="flex flex-col gap-1">
          <h2 className="text-2xl font-semibold">{title}</h2>
          <p className="text-background/70">{text}</p>
        </div>
      </div>
      <Button asChild size="lg">
        <Link href={ROUTES.contact}>
          Contact us
          <ArrowRight data-icon="inline-end" />
        </Link>
      </Button>
    </div>
  )
}
