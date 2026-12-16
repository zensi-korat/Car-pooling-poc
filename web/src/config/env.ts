// The ONE place the site reads env variables (set in .env, see .env.example).
// Each one is written out in full: Next.js only inlines `process.env.NEXT_PUBLIC_X` spelled literally.

export const env = {
  // The logged-in Pool app (Vite). Log in / Sign up links point here.
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:5173',
}
