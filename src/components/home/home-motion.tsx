'use client'

import { inView } from 'motion'
import { useEffect } from 'react'

import { reelOffsets, revealProgress, stackScale, wordOpacity } from '@/lib/motion'

// The home page's scroll motion (docs/05 section 5). Runs only when the head script chose full motion
// (D-024). One passive scroll listener; everything is computed in one requestAnimationFrame from
// scrollY and element boxes, and written only as --x / --p. No timers. Renders nothing.
export function HomeMotion() {
  useEffect(() => {
    if (document.documentElement.dataset.motion !== 'full') return

    // Section entrances: mark each section seen once 15% of it is visible.
    const stopInView = [...document.querySelectorAll<HTMLElement>('[data-section]')].map((el) =>
      inView(el, () => el.setAttribute('data-in', ''), { amount: 0.15 }),
    )

    const reel = document.querySelector<HTMLElement>('[data-reel]')
    const rows = [...document.querySelectorAll<HTMLElement>('[data-reel-row]')]
    const para = document.querySelector<HTMLElement>('[data-words]')
    const words = para ? [...para.querySelectorAll<HTMLElement>('[data-word]')] : []
    const stack = document.querySelector<HTMLElement>('[data-reasons]')
    const cards = stack ? [...stack.querySelectorAll<HTMLElement>('[data-reason]')] : []

    let frame = 0
    const update = () => {
      frame = 0
      const y = window.scrollY
      const vh = window.innerHeight
      if (reel && rows.length === 2) {
        const box = reel.getBoundingClientRect()
        if (box.bottom > 0 && box.top < vh) {
          const { one, two } = reelOffsets(y, box.top + y, vh)
          rows[0].style.setProperty('--x', `${one}px`)
          rows[1].style.setProperty('--x', `${two}px`)
        }
      }
      if (para) {
        const p = revealProgress(para.getBoundingClientRect(), vh)
        words.forEach((w, i) => w.style.setProperty('--p', wordOpacity(i, words.length, p).toFixed(3)))
      }
      if (stack) {
        const box = stack.getBoundingClientRect()
        const progress = (96 - box.top) / Math.max(1, box.height - (cards.at(-1)?.offsetHeight ?? 0))
        cards.forEach((c, i) => c.style.setProperty('--p', stackScale(i, progress).toFixed(4)))
      }
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      stopInView.forEach((stop) => stop())
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])
  return null
}
