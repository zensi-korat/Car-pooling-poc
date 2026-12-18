import type { Metadata } from 'next'
import { Figtree } from 'next/font/google'

import { SmoothScroll } from '@/components/motion'
import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import { env } from '@/config/env'

import './globals.css'

const figtree = Figtree({
  variable: '--font-figtree',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  // Turns relative URLs (share images, canonical links) into full ones.
  metadataBase: new URL(env.siteUrl),
  title: { default: 'Car Pool', template: '%s · Car Pool' },
  description: 'Share rides with people going your way, for daily commutes and city-to-city trips.',
  openGraph: { siteName: 'Car Pool', type: 'website', locale: 'en_IN' },
  twitter: { card: 'summary_large_image' },
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${figtree.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <SmoothScroll />
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  )
}
