'use client'

import { RotateCw } from 'lucide-react'
import Link from 'next/link'
import { useEffect } from 'react'

import { PageHero } from '@/components/PageHero'
import { Button } from '@/components/ui/button'
import { ROUTES } from '@/constants/routes'

type ErrorPageProps = Readonly<{ error: unknown; retry: () => void }>

// Shown in place of a page that threw (for example, the backend was down). Error boundaries must be client components.
export default function ErrorPage({ error, retry }: ErrorPageProps) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="flex flex-1 flex-col">
      <PageHero
        eyebrow="Something went wrong"
        title="We couldn’t load this page."
        text="It’s probably temporary. Try again in a moment."
      />
      <div className="mx-auto flex w-full max-w-6xl flex-wrap gap-3 px-4 py-16">
        <Button size="lg" onClick={retry}>
          <RotateCw data-icon="inline-start" />
          Try again
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href={ROUTES.home}>Back to the home page</Link>
        </Button>
      </div>
    </main>
  )
}
