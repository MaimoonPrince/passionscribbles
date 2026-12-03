'use client'

import { useEffect } from 'react'

// Starts the hero effects (docs/08 sections 7, 8 and 10; D-047) without putting them in first-load JS:
// only with full motion (D-024's head script already said no for reduced motion, Save-Data, Lite and weak
// devices), only once the browser is idle, and only when the hero is near the screen. Renders nothing.
export function HeroEffects() {
  useEffect(() => {
    if (document.documentElement.dataset.motion !== 'full') return
    const hero = document.querySelector<HTMLElement>('[data-hero]')
    const stage = hero?.querySelector<HTMLElement>('[data-stage]')
    if (!hero || !stage) return
    let cancelled = false
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        near.disconnect()
        const go = () => {
          if (!cancelled) import('@/components/effects/hero').then((m) => m.startHero(hero, stage)).catch(() => {})
        }
        // Safari has no requestIdleCallback; a short delay after load does the same job there.
        if (typeof requestIdleCallback === 'function') requestIdleCallback(go, { timeout: 1500 })
        else setTimeout(go, 300)
      },
      { rootMargin: '200px' },
    )
    near.observe(hero)
    return () => {
      cancelled = true
      near.disconnect()
    }
  }, [])
  return null
}
