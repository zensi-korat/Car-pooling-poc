'use client'

import { ArrowRight, Menu } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'

import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { APP_URLS, NAV_LINKS } from '@/constants/routes'
import { cn } from '@/lib/utils'

// Below md the header has no room for the page links, so they live in this slide-in panel.
export function MobileMenu() {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent className="gap-0 data-[side=right]:w-full">
        <SheetHeader className="border-b">
          <Logo />
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">Site pages and account links</SheetDescription>
        </SheetHeader>
        <nav className="flex flex-col p-4">
          {NAV_LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              aria-current={pathname === href ? 'page' : undefined}
              className={cn(
                'flex items-center justify-between border-b py-4 text-2xl font-semibold tracking-tight',
                pathname === href && 'text-primary',
              )}
            >
              {label}
              <ArrowRight className="size-5 text-primary" />
            </Link>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-3 p-4">
          <Button asChild size="lg">
            <a href={APP_URLS.signup}>Sign up</a>
          </Button>
          <Button asChild size="lg" variant="outline">
            <a href={APP_URLS.login}>Log in</a>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
