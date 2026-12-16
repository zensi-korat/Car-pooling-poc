import { env } from '@/config/env'

// Pages of the Vite app (its ROUTES). Logged-out visitors are sent to login, then back to the page.
export const APP_URLS = {
  login: `${env.appUrl}/login`,
  signup: `${env.appUrl}/signup`,
  findRide: `${env.appUrl}/rider/search`,
  offerRide: `${env.appUrl}/driver/rides/new`,
}
