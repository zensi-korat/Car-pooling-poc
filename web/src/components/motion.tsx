'use client'

import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { useEffect, useRef, type ReactNode } from 'react'

gsap.registerPlugin(useGSAP, ScrollTrigger)

// Only animate for people who haven't asked their device to reduce motion.
const MOTION_OK = '(prefers-reduced-motion: no-preference)'

type MotionProps = Readonly<{ children: ReactNode; className?: string }>

// Lenis drives the page scroll on GSAP's clock, so ScrollTrigger always sees the smoothed position.
export function SmoothScroll() {
  useEffect(() => {
    if (!window.matchMedia(MOTION_OK).matches) return
    const lenis = new Lenis()
    lenis.on('scroll', ScrollTrigger.update)
    const tick = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    return () => {
      gsap.ticker.remove(tick)
      lenis.destroy()
    }
  }, [])
  return null
}

// Its direct children fade up one after another when it scrolls into view.
export function Reveal({ children, className }: MotionProps) {
  const ref = useRef<HTMLDivElement>(null)
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        if (!ref.current) return
        gsap.from(ref.current.children, {
          y: 48,
          opacity: 0,
          duration: 0.9,
          stagger: 0.12,
          ease: 'power3.out',
          // Remove GSAP's inline styles when done, or they'd override Tailwind's hover:-translate-y-1.
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: ref.current, start: 'top 85%' },
        })
      })
    },
    { scope: ref },
  )
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}

// Its direct children (rows wider than the screen) slide sideways while it scrolls past, alternating direction.
export function ScrollRows({ children, className }: MotionProps) {
  const ref = useRef<HTMLDivElement>(null)
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        if (!ref.current) return
        gsap.fromTo(
          ref.current.children,
          { xPercent: (index: number) => (index % 2 ? -25 : 0) },
          {
            xPercent: (index: number) => (index % 2 ? 0 : -25),
            ease: 'none',
            scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'bottom top', scrub: true },
          },
        )
      })
    },
    { scope: ref },
  )
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}

// Grows from 85% to full size as it scrolls up to the middle of the screen.
export function GrowOnScroll({ children, className }: MotionProps) {
  const ref = useRef<HTMLDivElement>(null)
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.fromTo(
          ref.current,
          { scale: 0.85 },
          {
            scale: 1,
            ease: 'none',
            scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'center center', scrub: true },
          },
        )
      })
    },
    { scope: ref },
  )
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}

const RUPEES = new Intl.NumberFormat('en-IN')

// Counts up from 0 when it scrolls into view. The HTML already holds the final number, for search engines and no-JS.
export function CountUp({ value, className }: Readonly<{ value: number; className?: string }>) {
  const ref = useRef<HTMLSpanElement>(null)
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const element = ref.current
        if (!element) return
        const counter = { value: 0 }
        element.textContent = '0'
        gsap.to(counter, {
          value,
          duration: 1.6,
          ease: 'power2.out',
          onUpdate: () => {
            element.textContent = RUPEES.format(Math.round(counter.value))
          },
          scrollTrigger: { trigger: element, start: 'top 85%' },
        })
        return () => {
          element.textContent = RUPEES.format(value)
        }
      })
    },
    { scope: ref },
  )
  return (
    <span ref={ref} className={className}>
      {RUPEES.format(value)}
    </span>
  )
}

// For a list of [data-step] items: lights each [data-step-dot] and fills each [data-step-line] as its step passes
// 60% of the screen height.
export function StepProgress({ children, className }: MotionProps) {
  const ref = useRef<HTMLDivElement>(null)
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        ref.current?.querySelectorAll('[data-step]').forEach((step) => {
          const dot = step.querySelector('[data-step-dot]')
          const line = step.querySelector('[data-step-line]')
          ScrollTrigger.create({
            trigger: step,
            start: 'top 60%',
            onEnter: () => dot?.setAttribute('data-active', ''),
            onLeaveBack: () => dot?.removeAttribute('data-active'),
          })
          if (line) {
            gsap.fromTo(
              line,
              { scaleY: 0 },
              {
                scaleY: 1,
                ease: 'none',
                scrollTrigger: { trigger: step, start: 'top 60%', end: 'bottom 60%', scrub: true },
              },
            )
          }
        })
      })
    },
    { scope: ref },
  )
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}
