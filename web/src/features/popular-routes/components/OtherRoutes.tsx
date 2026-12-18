import { ArrowRight } from 'lucide-react'
import Link from 'next/link'

import { Reveal } from '@/components/motion'
import { ROUTES } from '@/constants/routes'

import type { PopularRoute } from '../api/popularRoutesSchema'

export function OtherRoutes({ routes }: Readonly<{ routes: PopularRoute[] }>) {
  return (
    <section className="bg-muted">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-20">
        <h2 className="text-2xl font-bold tracking-tight">More popular routes</h2>
        <Reveal className="flex flex-wrap gap-3">
          {routes.map(({ slug, fromLabel, toLabel }) => (
            <Link
              key={slug}
              href={ROUTES.popularRoute(slug)}
              className="flex items-center gap-2 rounded-full border bg-card px-4 py-2 font-semibold transition-colors hover:border-primary hover:text-primary"
            >
              {fromLabel}
              <ArrowRight className="size-4 text-primary" />
              {toLabel}
            </Link>
          ))}
        </Reveal>
      </div>
    </section>
  )
}
