import { Logo } from '@/components/Logo'
import { MobileMenu } from '@/components/MobileMenu'
import { NavLink } from '@/components/NavLink'
import { ScrollHeader } from '@/components/ScrollHeader'
import { Button } from '@/components/ui/button'
import { APP_URLS, NAV_LINKS } from '@/constants/routes'

export function SiteHeader() {
  return (
    <ScrollHeader>
      <div className="mx-auto flex h-full w-full max-w-6xl items-center justify-between gap-4 px-4">
        <Logo />
        <nav className="flex items-center gap-2">
          <div className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map(({ href, label }) => (
              <NavLink key={href} href={href} label={label} />
            ))}
          </div>
          <Button asChild variant="ghost" className="hidden md:inline-flex">
            <a href={APP_URLS.login}>Log in</a>
          </Button>
          <Button asChild className="rounded-full px-4">
            <a href={APP_URLS.signup}>Sign up</a>
          </Button>
          <MobileMenu />
        </nav>
      </div>
    </ScrollHeader>
  )
}
