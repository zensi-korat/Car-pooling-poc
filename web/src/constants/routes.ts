import { env } from '@/config/env'

// Every page path of this site. Never write a '/…' path string in href= anywhere else.
export const ROUTES = {
  home: '/',
  howItWorks: '/#how-it-works',
  drivers: '/drivers',
  faq: '/faq',
  rides: '/rides',
  safety: '/safety',
  contact: '/contact',
  popularRoute: (slug: string) => `/routes/${slug}`,
} as const

// Pages of the Vite app (its ROUTES). Logged-out visitors are sent to login, then back to the page.
export const APP_URLS = {
  login: `${env.appUrl}/login`,
  signup: `${env.appUrl}/signup`,
  findRide: `${env.appUrl}/rider/search`,
  offerRide: `${env.appUrl}/driver/rides/new`,
} as const

// Header and mobile menu links.
export const NAV_LINKS = [
  { href: ROUTES.howItWorks, label: 'How it works' },
  { href: ROUTES.drivers, label: 'For drivers' },
  { href: ROUTES.faq, label: 'FAQ' },
] as const

// The footer has room for every page.
export const FOOTER_LINKS = [
  { href: ROUTES.home, label: 'Home' },
  { href: ROUTES.rides, label: 'Find a ride' },
  { href: ROUTES.howItWorks, label: 'How it works' },
  { href: ROUTES.drivers, label: 'For drivers' },
  { href: ROUTES.safety, label: 'Safety' },
  { href: ROUTES.faq, label: 'FAQ' },
  { href: ROUTES.contact, label: 'Contact' },
] as const
