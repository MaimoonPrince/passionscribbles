'use client'

import { useId, useRef, useState, type ReactNode } from 'react'

import { nextTabIndex } from '@/lib/catalogue/card'

type Tab = 'handwriting' | 'drawing'
const ORDER: Tab[] = ['handwriting', 'drawing']

// "Handwriting | Drawing" over the students' work (D-056): a real tablist (arrow keys, Home, End),
// styled like the listing tabs. A count shows only when there is something to count.
export function WorksTabs({ label, labels, counts, panels }: { label: string; labels: Record<Tab, string>; counts: Record<Tab, number>; panels: Record<Tab, ReactNode> }) {
  const [active, setActive] = useState<Tab>('handwriting')
  const id = useId()
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  return (
    <>
      <div role="tablist" aria-label={label} className="relative mb-8 inline-grid max-w-full grid-cols-2 gap-1 rounded-pill bg-surface p-1 shadow-card">
        <span
          aria-hidden
          className={`absolute inset-y-1 left-1 w-[calc((100%-12px)/2)] rounded-pill bg-fg in-data-[motion=full]:transition-transform in-data-[motion=full]:duration-[320ms] ${active === 'drawing' ? 'translate-x-[calc(100%+4px)]' : ''}`}
        />
        {ORDER.map((tab, i) => {
          const selected = tab === active
          return (
            <button
              key={tab}
              ref={(el) => {
                refs.current[i] = el
              }}
              type="button"
              role="tab"
              id={`${id}-${tab}`}
              aria-selected={selected}
              aria-controls={`${id}-${tab}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(tab)}
              onKeyDown={(e) => {
                const next = nextTabIndex(e.key, i, ORDER.length)
                if (next === null) return
                e.preventDefault()
                setActive(ORDER[next])
                refs.current[next]?.focus()
              }}
              className={`relative inline-flex min-h-12 min-w-0 items-center justify-center gap-2.5 rounded-pill px-4 py-2 font-semibold leading-tight transition-colors duration-300 sm:px-6 ${selected ? 'text-ground' : 'text-fg'}`}
            >
              {labels[tab]}
              {counts[tab] > 0 && (
                <span className={`inline-grid h-[22px] min-w-[22px] place-items-center rounded-pill px-1.5 text-[0.8125rem] tabular-nums ${selected ? 'bg-lilac text-ink' : 'bg-fg/10 text-fg'}`}>
                  {counts[tab]}
                </span>
              )}
            </button>
          )
        })}
      </div>
      {ORDER.map((tab) => (
        <div key={tab} role="tabpanel" id={`${id}-${tab}-panel`} aria-labelledby={`${id}-${tab}`} hidden={tab !== active}>
          {panels[tab]}
        </div>
      ))}
    </>
  )
}
