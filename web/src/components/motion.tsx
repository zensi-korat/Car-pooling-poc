'use client'

import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'

import { cn } from '@/lib/utils'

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

// Transparent over the home page's dark hero; light with a border once scrolled, and on every other page.
export function ScrollHeader({ children }: Readonly<{ children: ReactNode }>) {
  const pathname = usePathname()
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  const overHero = pathname === '/' && !scrolled
  return (
    <header
      className={cn(
        'sticky top-0 z-20 h-14 border-b transition-colors duration-300',
        overHero ? 'border-transparent text-background' : 'bg-background/80 text-foreground backdrop-blur',
      )}
    >
      {children}
    </header>
  )
}
