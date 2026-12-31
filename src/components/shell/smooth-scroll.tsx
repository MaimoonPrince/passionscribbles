'use client'

import 'lenis/dist/lenis.css'

import { useEffect } from 'react'

// Lenis smoothing (docs/05 section 5), only when the head script chose full motion (D-024). Loaded
// after hydration so it never adds to first-load JS; Lite mode and reduced motion keep native scroll.
// Touch screens too: Lenis only smooths a mouse wheel, but it would run on every frame there (D-070).
export function SmoothScroll() {
  useEffect(() => {
    if (document.documentElement.dataset.motion !== 'full' || !matchMedia('(pointer: fine)').matches) return
    let lenis: { destroy: () => void } | undefined
    let cancelled = false
    void import('lenis').then(({ default: Lenis }) => {
      if (!cancelled) lenis = new Lenis({ autoRaf: true })
    })
    return () => {
      cancelled = true
      lenis?.destroy()
    }
  }, [])
  return null
}
