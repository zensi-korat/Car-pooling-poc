import type { MetadataRoute } from 'next'

import { env } from '@/config/env'

// /robots.txt: every crawler may read every page, and here is the sitemap.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: new URL('/sitemap.xml', env.siteUrl).toString(),
  }
}
