import { CallToAction } from '@/components/CallToAction'
import { Hero } from '@/features/home/components/Hero'
import { HowItWorks } from '@/features/home/components/HowItWorks'
import { TwoWays } from '@/features/home/components/TwoWays'
import { WhyPool } from '@/features/home/components/WhyPool'
import { RouteRibbon } from '@/features/popular-routes/components/RouteRibbon'
import { RideSearchForm } from '@/features/ride-search/components/RideSearchForm'
import { StatsStrip } from '@/features/stats/components/StatsStrip'
import { Testimonials } from '@/features/testimonials/components/Testimonials'

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col">
      <Hero>
        <RideSearchForm />
      </Hero>
      <RouteRibbon />
      <StatsStrip />
      <HowItWorks />
      <WhyPool />
      <TwoWays />
      <Testimonials />
      <CallToAction />
    </main>
  )
}
