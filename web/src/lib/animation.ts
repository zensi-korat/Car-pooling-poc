// Plain CSS entrance (tw-animate-css): it plays as soon as the HTML arrives, before any JavaScript.
// Add a delay-* class next to it to stagger elements. Lives outside motion.tsx because server components use it,
// and a 'use client' file can only hand components to the server, not plain values.
export const ENTER =
  'motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-8 motion-safe:duration-700 motion-safe:fill-mode-both'
