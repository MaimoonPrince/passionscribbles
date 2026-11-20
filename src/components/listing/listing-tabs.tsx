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
export function ListingTabs({ lang, initial, navigate, labels, counts, label, panels }: Props) {
  const [active, setActive] = useState<Tab>(initial)
  const id = useId()
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  const select = (tab: Tab, focus = false) => {
    setActive(tab)
    if (focus) refs.current[ORDER.indexOf(tab)]?.focus()
    // Both routes show the same listing, so only the address changes (no server round trip).
    if (navigate) window.history.replaceState(null, '', `/${lang}/${tab}`)
  }

  return (
    <>
      <div role="tablist" aria-label={label} className="mb-9 inline-flex max-w-full gap-1 rounded-pill border border-mist bg-paper-2 p-1">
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
              className={`inline-flex min-h-12 items-center gap-2.5 rounded-pill py-2 pl-5 pr-2.5 font-semibold transition-colors duration-300 ${selected ? 'bg-slate text-paper' : 'text-ink'}`}
            >
              {labels[tab]}
              <span className="inline-grid h-[22px] min-w-[22px] place-items-center rounded-pill border border-mist bg-paper px-1.5 text-[0.8125rem] tabular-nums text-ink">
                {counts[tab]}
              </span>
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
