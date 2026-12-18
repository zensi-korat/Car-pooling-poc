// The ONE place the site reads env variables (set in .env, see .env.example).
// Each one is written out in full: Next.js only inlines `process.env.NEXT_PUBLIC_X` spelled literally.

// No fallback on purpose: a missing value must stop the build, not ship links to localhost.
function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`${name} is not set. Copy .env.example to .env (or set it on the server).`)
  return value
}

export const env = {
  // The logged-in Pool app (Vite). Log in / Sign up links point here.
  appUrl: required('NEXT_PUBLIC_APP_URL', process.env.NEXT_PUBLIC_APP_URL),
  // This marketing site's own address. Absolute links (sitemap, share images) are built from it.
  siteUrl: required('NEXT_PUBLIC_SITE_URL', process.env.NEXT_PUBLIC_SITE_URL),
}
