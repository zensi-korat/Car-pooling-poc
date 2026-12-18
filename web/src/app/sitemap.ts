import type { MetadataRoute } from 'next'

import { env } from '@/config/env'
import { ROUTES } from '@/constants/routes'
import { listPopularRoutes } from '@/features/popular-routes/api/popularRoutesApi'

// /sitemap.xml: every page search engines should know about. /rides is left out on purpose (noindex).
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = [ROUTES.home, ROUTES.drivers, ROUTES.safety, ROUTES.faq, ROUTES.contact]
  const routes = await listPopularRoutes()
  return [...pages, ...routes.map(({ slug }) => ROUTES.popularRoute(slug))].map((path) => ({
    url: new URL(path, env.siteUrl).toString(),
  }))
}
