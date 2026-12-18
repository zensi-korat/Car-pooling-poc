import { ArrowUpRight } from 'lucide-react'
import Link from 'next/link'

import { Logo } from '@/components/Logo'
import { APP_URLS, FOOTER_LINKS } from '@/constants/routes'

const APP_LINKS = [
  { href: APP_URLS.offerRide, label: 'Offer a ride' },
  { href: APP_URLS.signup, label: 'Sign up' },
  { href: APP_URLS.login, label: 'Log in' },
]

// The current time can't be read while a page is prerendered (cacheComponents); cache it instead.
async function CopyrightYear() {
  'use cache'
  return new Date().getFullYear()
}

export function SiteFooter() {
  return (
    <footer className="overflow-hidden bg-foreground text-background">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 pt-20">
        <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
          <div className="flex max-w-sm flex-col gap-4">
            <Logo />
            <p className="text-background/60">
              Car-pooling for daily commutes and city-to-city trips. Share the ride, split the cost.
            </p>
          </div>
          <nav aria-label="Explore" className="flex flex-col gap-3">
            <p className="text-sm font-semibold tracking-widest text-background/50 uppercase">Explore</p>
            {FOOTER_LINKS.map(({ href, label }) => (
              <Link key={href} href={href} className="w-fit hover:text-primary">
                {label}
              </Link>
            ))}
          </nav>
          <nav aria-label="Get started" className="flex flex-col gap-3">
            <p className="text-sm font-semibold tracking-widest text-background/50 uppercase">Get started</p>
            {APP_LINKS.map(({ href, label }) => (
              <a key={href} href={href} className="group flex w-fit items-center gap-1 hover:text-primary">
                {label}
                <ArrowUpRight className="size-4 opacity-50 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            ))}
          </nav>
        </div>
        <div className="flex flex-col gap-2 border-t border-background/10 pt-6 text-sm text-background/50 sm:flex-row sm:justify-between">
          <p>
            © <CopyrightYear /> Pool. All rights reserved.
          </p>
          <p>Made for people who share the road.</p>
        </div>
      </div>
      <p
        aria-hidden
        className="-mb-[0.12em] text-center text-[28vw] leading-none font-bold tracking-tighter text-background/5 select-none"
      >
        Pool
      </p>
    </footer>
  )
}
