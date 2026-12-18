'use client'

import { useEffect, useState, type ReactNode } from 'react'

import { cn } from '@/lib/utils'

// Every page opens with a dark hero (Hero or PageHero): see-through at the top, light with a border once scrolled.
export function ScrollHeader({ children }: Readonly<{ children: ReactNode }>) {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return (
    <header
      className={cn(
        'sticky top-0 z-20 h-14 border-b transition-colors duration-300',
        scrolled ? 'bg-background/80 text-foreground backdrop-blur' : 'border-transparent text-background',
      )}
    >
      {children}
    </header>
  )
}
