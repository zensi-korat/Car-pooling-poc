import { CallToAction, Features, Hero, HowItWorks, RouteRibbon } from '@/components/sections'

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col">
      <Hero />
      <RouteRibbon />
      <HowItWorks />
      <Features />
      <CallToAction />
    </main>
  )
}
