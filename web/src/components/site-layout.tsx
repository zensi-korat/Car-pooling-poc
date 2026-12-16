import { Car } from 'lucide-react'
import Link from 'next/link'

import { ScrollHeader } from '@/components/motion'
import { Button } from '@/components/ui/button'
import { APP_URLS } from '@/lib/app-urls'

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
      <Car className="size-6 text-primary" />
      Pool
    </Link>
  )
}

export function SiteHeader() {
  return (
    <ScrollHeader>
      <div className="mx-auto flex h-full w-full max-w-6xl items-center justify-between gap-4 px-4">
        <Logo />
        <nav className="flex items-center gap-2">
          <Button asChild variant="ghost">
            <a href={APP_URLS.login}>Log in</a>
          </Button>
          <Button asChild>
            <a href={APP_URLS.signup}>Sign up</a>
          </Button>
        </nav>
      </div>
    </ScrollHeader>
  )
}

// The current time can't be read while a page is prerendered (cacheComponents); cache it instead.
async function CopyrightYear() {
  'use cache'
  return new Date().getFullYear()
}

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <Logo />
        <p>Share rides with people going your way.</p>
        <p>
          © <CopyrightYear /> Pool
        </p>
      </div>
    </footer>
  )
}
