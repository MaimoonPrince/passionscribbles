'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'

// A flip card (D-056): the whole card is one button. Tap, click, Enter or Space turns it; on devices
// with a mouse, hovering shows the back too. Only the face in front is read by screen readers. The turn
// is a 3D rotation with full motion and a cross-fade with Lite mode or reduced motion (globals.css).
export function FlipCard({ front, back }: { front: ReactNode; back: ReactNode }) {
  const [flipped, setFlipped] = useState(false)
  return (
    <button type="button" aria-pressed={flipped} onClick={() => setFlipped((f) => !f)} className="flip block w-full rounded-card text-left [perspective:1400px]">
      <span className="flip-inner" data-flipped={flipped || undefined}>
        <span aria-hidden={flipped} className="flip-face">
          {front}
        </span>
        <span aria-hidden={!flipped} className="flip-face flip-back">
          {back}
        </span>
      </span>
    </button>
  )
}

// Phones: a snap row with previous/next buttons and no raw scrollbar. From 768px: a grid.
export function FlipRow({ children, prev, next }: { children: ReactNode; prev: string; next: string }) {
  const row = useRef<HTMLUListElement>(null)
  const move = (dir: 1 | -1) => row.current?.scrollBy({ left: dir * row.current.clientWidth * 0.85, behavior: 'smooth' })
  const arrow = 'grid size-11 place-items-center rounded-pill bg-surface text-fg shadow-card'
  return (
    <div>
      <ul
        ref={row}
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </ul>
      <div className="mt-4 flex justify-end gap-2 md:hidden">
        <button type="button" onClick={() => move(-1)} aria-label={prev} className={arrow}>
          <ChevronLeft aria-hidden className="size-5" />
        </button>
        <button type="button" onClick={() => move(1)} aria-label={next} className={arrow}>
          <ChevronRight aria-hidden className="size-5" />
        </button>
      </div>
    </div>
  )
}
