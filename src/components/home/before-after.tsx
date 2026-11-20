'use client'

import { ChevronsLeftRight } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { sliderFromPointer, sliderKey } from '@/lib/motion'

// One before/after pair (docs/05 section 5): the "after" layer is clipped to the handle. The handle
// follows the pointer 1:1 with no easing; arrow keys move it 5%. Works the same in Lite mode, since
// it only moves when you move it. The position is the only inline value (--p, 0 to 100).
export function BeforeAfter({ before, after, label }: { before: ReactNode; after: ReactNode; label: string }) {
  const [value, setValue] = useState(50)
  const [dragging, setDragging] = useState(false)

  const follow = (e: React.PointerEvent<HTMLDivElement>) => setValue(sliderFromPointer(e.clientX, e.currentTarget.getBoundingClientRect()))

  return (
    <div
      className="relative aspect-[4/3] cursor-ew-resize touch-pan-y select-none overflow-hidden rounded-card"
      style={{ '--p': value } as React.CSSProperties}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        setDragging(true)
        follow(e)
      }}
      onPointerMove={(e) => dragging && follow(e)}
      onPointerUp={() => setDragging(false)}
      onPointerCancel={() => setDragging(false)}
    >
      <div className="absolute inset-0">{before}</div>
      <div className="absolute inset-0 [clip-path:inset(0_0_0_calc(var(--p,50)*1%))]">{after}</div>
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        aria-valuetext={`${Math.round(value)}%`}
        onKeyDown={(e) => {
          const next = sliderKey(e.key, value)
          if (next === null) return
          e.preventDefault()
          setValue(next)
        }}
        className="absolute inset-y-0 left-[calc(var(--p,50)*1%)] w-11 -translate-x-1/2 rounded-pill focus-visible:outline-offset-0"
      >
        <span aria-hidden className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-paper shadow-card" />
        <span aria-hidden className="absolute left-1/2 top-1/2 grid size-9 -translate-1/2 place-items-center rounded-pill border border-mist bg-paper-2 text-storm shadow-card">
          <ChevronsLeftRight className="size-5" />
        </span>
      </div>
    </div>
  )
}
