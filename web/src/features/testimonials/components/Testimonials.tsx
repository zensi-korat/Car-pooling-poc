import { Quote } from 'lucide-react'

import { Reveal } from '@/components/motion'
import { SectionHeading } from '@/components/SectionHeading'

import { listTestimonials } from '../api/testimonialsApi'
import type { TestimonialRole } from '../api/testimonialsSchema'

const ROLE_LABELS: Record<TestimonialRole, string> = { RIDER: 'Rider', DRIVER: 'Driver' }

export async function Testimonials() {
  const testimonials = await listTestimonials()
  if (testimonials.length === 0) return null

  return (
    <section className="bg-muted">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 py-24">
        <SectionHeading eyebrow="From the road" title="People who already share the ride." />
        <Reveal className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {testimonials.map(({ id, name, role, city, quote }) => (
            <figure
              key={id}
              className="flex flex-col justify-between gap-8 rounded-3xl bg-card p-8 ring-1 ring-foreground/10"
            >
              <blockquote className="flex flex-col gap-4">
                <Quote className="size-8 text-primary/40" />
                <p className="text-lg leading-relaxed">{quote}</p>
              </blockquote>
              <figcaption className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
                  {name[0]}
                </span>
                <span className="flex flex-col">
                  <span className="font-semibold">{name}</span>
                  <span className="text-sm text-muted-foreground">
                    {ROLE_LABELS[role]}
                    {city && ` · ${city}`}
                  </span>
                </span>
              </figcaption>
            </figure>
          ))}
        </Reveal>
      </div>
    </section>
  )
}
