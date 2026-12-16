import type { Metadata } from 'next'
import { Figtree } from 'next/font/google'

import { SmoothScroll } from '@/components/motion'
import { SiteFooter, SiteHeader } from '@/components/site-layout'

import './globals.css'

const figtree = Figtree({
  variable: '--font-figtree',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: 'Pool',
  description: 'Share rides with people going your way, for daily commutes and city-to-city trips.',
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
