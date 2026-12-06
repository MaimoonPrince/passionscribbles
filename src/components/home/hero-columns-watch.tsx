'use client'

import { useEffect } from 'react'

// Pauses the hero columns' CSS loop while the hero is off screen (D-055), so phones don't spend
// battery on pictures nobody sees. Renders nothing.
export function HeroColumnsWatch() {
  useEffect(() => {
    const hero = document.querySelector<HTMLElement>('[data-hero]')
    if (!hero) return
    const watch = new IntersectionObserver(([e]) => hero.toggleAttribute('data-offscreen', !e.isIntersecting))
    watch.observe(hero)
    return () => watch.disconnect()
  }, [])
  return null
}
