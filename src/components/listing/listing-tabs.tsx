'use client'

import { useId, useRef, useState, type ReactNode } from 'react'

import { nextTabIndex } from '@/lib/catalogue/card'

type Tab = 'workbooks' | 'courses'
type Props = {
  lang: string
  initial: Tab
  navigate: boolean // true on /workbooks and /courses: switching updates the address
  labels: Record<Tab, string>
  counts: Record<Tab, number>
  label: string
  panels: Record<Tab, ReactNode>
}

const ORDER: Tab[] = ['workbooks', 'courses']

// "Workbooks ⑦ | Courses ④" (docs/05 section 7.1): a real tablist with arrow keys, Home and End.
// Equal-width tabs; one dark pill (ink on light, cream on dark) slides under the active tab (320ms, full motion only).
export function ListingTabs({ lang, initial, navigate, labels, counts, label, panels }: Props) {
  const [active, setActive] = useState<Tab>(initial)
  const [switched, setSwitched] = useState(false) // the first panel shows still; later ones fade in
  const id = useId()
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  const select = (tab: Tab, focus = false) => {
    setActive(tab)
    setSwitched(true)
    if (focus) refs.current[ORDER.indexOf(tab)]?.focus()
    // Both routes show the same listing, so only the address changes (no server round trip).
    if (navigate) window.history.replaceState(null, '', `/${lang}/${tab}`)
  }

  return (
    <>
      <div role="tablist" aria-label={label} className="relative mb-9 inline-grid max-w-full grid-cols-2 gap-1 rounded-pill bg-surface p-1 shadow-card">
        <span
          aria-hidden
          className={`absolute inset-y-1 left-1 w-[calc(50%-6px)] rounded-pill bg-fg in-data-[motion=full]:transition-transform in-data-[motion=full]:duration-[320ms] in-data-[motion=full]:ease-[cubic-bezier(.16,1,.3,1)] ${active === ORDER[1] ? 'translate-x-[calc(100%+4px)]' : ''}`}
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
              onClick={() => select(tab)}
              onKeyDown={(e) => {
                const next = nextTabIndex(e.key, i, ORDER.length)
                if (next === null) return
                e.preventDefault()
                select(ORDER[next], true)
              }}
              className={`relative inline-flex min-h-12 items-center justify-center gap-2.5 rounded-pill py-2 pl-5 pr-2.5 font-semibold transition-colors duration-300 ${selected ? 'text-ground' : 'text-fg'}`}
            >
              {labels[tab]}
              <span className={`inline-grid h-[22px] min-w-[22px] place-items-center rounded-pill px-1.5 text-[0.8125rem] tabular-nums ${selected ? 'bg-lilac text-ink' : 'bg-fg/10 text-fg'}`}>
                {counts[tab]}
              </span>
            </button>
          )
        })}
      </div>
      {ORDER.map((tab) => (
        <div key={tab} role="tabpanel" id={`${id}-${tab}-panel`} aria-labelledby={`${id}-${tab}`} hidden={tab !== active} className={switched ? 'in-data-[motion=full]:animate-[card-in_320ms_cubic-bezier(.16,1,.3,1)]' : undefined}>
          {panels[tab]}
        </div>
      ))}
    </>
  )
}
