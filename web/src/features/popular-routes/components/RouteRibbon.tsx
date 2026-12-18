import { ArrowRight } from 'lucide-react'
import Link from 'next/link'

import { ScrollRows } from '@/components/motion'
import { ROUTES } from '@/constants/routes'
import { cn } from '@/lib/utils'

import { listPopularRoutes } from '../api/popularRoutesApi'

// The home page's two sliding rows of route chips: first half of the routes on top, the rest below.
export async function RouteRibbon() {
  const routes = await listPopularRoutes()
  const half = Math.ceil(routes.length / 2)
  const rows = [routes.slice(0, half), routes.slice(half)]

  return (
    <section aria-label="Popular routes" className="overflow-hidden border-b py-8">
      <ScrollRows className="flex flex-col gap-3">
        {rows.map((row, rowIndex) => (
          <div key={rowIndex} className="flex w-max gap-3">
            {[...row, ...row, ...row].map(({ slug, fromLabel, toLabel }, index) => (
              <Link
                key={`${slug}-${index}`}
                href={ROUTES.popularRoute(slug)}
                tabIndex={index < row.length ? undefined : -1}
                className={cn(
                  'flex items-center gap-2 rounded-full border px-4 py-2 text-lg font-semibold whitespace-nowrap transition-colors hover:border-primary hover:text-primary sm:text-2xl',
                  rowIndex % 2 && 'border-transparent bg-secondary text-secondary-foreground',
                )}
              >
                {fromLabel}
                <ArrowRight className="size-4 text-primary sm:size-5" />
                {toLabel}
              </Link>
            ))}
          </div>
        ))}
      </ScrollRows>
    </section>
  )
}
