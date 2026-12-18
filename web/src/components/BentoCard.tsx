import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

type BentoCardProps = Readonly<{
  icon: LucideIcon
  title: string
  text: string
  children: ReactNode
  dark?: boolean
  className?: string
}>

// A bento tile: a small picture of the product on top, the text below.
export function BentoCard({ icon: Icon, title, text, children, dark = false, className }: BentoCardProps) {
  return (
    <Card
      className={cn(
        'justify-between gap-10 rounded-3xl py-8 transition-transform duration-300 hover:-translate-y-1 hover:shadow-xl',
        dark && 'bg-foreground text-background ring-0',
        className,
      )}
    >
      <CardContent className="px-8">{children}</CardContent>
      <CardHeader className="gap-2 px-8">
        <CardTitle className="flex items-center gap-2 text-xl font-semibold">
          <Icon className="size-5 text-primary" />
          {title}
        </CardTitle>
        <CardDescription className={cn('max-w-md text-base', dark && 'text-background/70')}>{text}</CardDescription>
      </CardHeader>
    </Card>
  )
}
