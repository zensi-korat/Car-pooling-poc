'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type NavLinkProps = Readonly<{ href: string; label: string }>

// A header link that knows if it's the current page (usePathname only works in the browser: 'use client').
export function NavLink({ href, label }: NavLinkProps) {
  const isActive = usePathname() === href
  return (
    <Button asChild variant="ghost" className={cn('rounded-full', isActive && 'bg-primary/15 text-primary')}>
      <Link href={href} aria-current={isActive ? 'page' : undefined}>
        {label}
      </Link>
    </Button>
  )
}
