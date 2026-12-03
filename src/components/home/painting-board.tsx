'use client'

import { useEffect, useRef } from 'react'

import type { Copy } from '@/content/copy'
import { PAINTINGS } from '@/content/paintings'

const small = 'inline-flex min-h-11 items-center justify-center rounded-pill px-4 py-2 text-[0.9375rem] font-semibold leading-tight transition-colors duration-200'

// The board's frame, buttons and credit line (D-050, D-051). Its code is a separate chunk, loaded only when
// the visitor scrolls near it. With Lite mode (D-024) strokes appear at once instead of growing.
export function PaintingBoard({ words }: { words: Copy['drawing'] }) {
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = root.current
    if (!el) return
    let started = false
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || started) return
        started = true
        near.disconnect()
        const paintings = PAINTINGS.map((p) => ({ id: p.id, credit: `${words.credit} ${p.title} · ${p.artist}, ${p.date} · ${p.museum}, ${words.publicDomain}` }))
        const instant = document.documentElement.dataset.motion !== 'full'
        import('@/components/effects/painting-board').then((m) => m.startBoard(el, { paintings, words, instant })).catch(() => {})
      },
      { rootMargin: '300px' },
    )
    near.observe(el)
    return () => near.disconnect()
  }, [words])

  return (
    <div ref={root}>
      <div
        data-easel
        role="img"
        aria-label={words.board}
        className="relative aspect-[4/3] cursor-crosshair touch-none overflow-hidden rounded-card bg-cream shadow-card ring-[10px] ring-paper"
      >
        <span data-hint className="pointer-events-none absolute inset-0 m-auto h-max w-max max-w-[86%] text-center text-[clamp(1rem,2vw,1.25rem)] font-semibold text-ink-2">
          {words.loading}
        </span>
      </div>
      <div className="mt-6 flex flex-wrap gap-2.5">
        <button type="button" data-act="next" className={`${small} bg-ink text-cream hover:bg-night`}>
          {words.next}
        </button>
        <button type="button" data-act="auto" className={`${small} bg-paper text-ink hover:bg-cream`}>
          {words.auto}
        </button>
        <button type="button" data-act="clear" className={`${small} bg-paper text-ink hover:bg-cream`}>
          {words.clear}
        </button>
      </div>
      <p data-credit className="mt-2.5 text-[0.8125rem] text-ink-2" />
    </div>
  )
}
