import { Search } from 'lucide-react'
import Link from 'next/link'

import { PageHero } from '@/components/PageHero'
import { Button } from '@/components/ui/button'
import { APP_URLS, ROUTES } from '@/constants/routes'

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col">
      <PageHero eyebrow="404" title="This page took a wrong turn." text="The page you are looking for doesn’t exist." />
      <div className="mx-auto flex w-full max-w-6xl flex-wrap gap-3 px-4 py-16">
        <Button asChild size="lg">
          <Link href={ROUTES.home}>Back to the home page</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <a href={APP_URLS.findRide}>
            <Search data-icon="inline-start" />
            Find a ride
          </a>
        </Button>
      </div>
    </main>
  )
}
