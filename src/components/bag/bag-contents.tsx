'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

import { primaryButton, quietButton } from '@/components/ui/button-styles'
import type { Copy } from '@/content/copy'
import { BAG_EVENT, readBag, writeBag } from '@/lib/bag/browser'
import { removeLine, setQuantity, type BagLine } from '@/lib/bag/cookie'
import type { Quote } from '@/lib/checkout/price'
import type { Format, Style } from '@/lib/catalogue/buy-box'
import type { Locale } from '@/lib/i18n'
import { formatInr } from '@/lib/money'

type Words = Copy['bag'] & { formats: Record<Format, string>; styles: Record<Style, string> }
type State = { kind: 'loading' } | { kind: 'empty' } | { kind: 'error' } | { kind: 'ok'; quote: Quote }

// Only ids and quantities go to the server; every amount on screen comes back from it.
const askQuote = (lines: BagLine[]) =>
  fetch('/api/bag/quote', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ items: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })) }),
  })

// The bag's lines, steppers and totals (docs/05 8.1, step 1). Used by the drawer and /[lang]/bag.
export function BagContents({ lang, words }: { lang: Locale; words: Words }) {
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [removed, setRemoved] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let latest = 0
    async function load() {
      const mine = ++latest
      const lines = readBag()
      const res = lines.length ? await askQuote(lines) : null
      if (mine !== latest) return // a newer change is already being priced
      if (!res) return setState({ kind: 'empty' })
      if (res.status === 422) {
        // Something is no longer sold: price each line alone and keep only the ones that still are.
        const keep: BagLine[] = []
        for (const line of lines) if ((await askQuote([line])).status !== 422) keep.push(line)
        if (keep.length < lines.length) {
          setRemoved(true)
          return writeBag(keep) // fires BAG_EVENT, which prices the bag again
        }
      }
      if (!res.ok) return setState({ kind: 'error' })
      setState({ kind: 'ok', quote: (await res.json()) as Quote })
    }
    const run = () => void load().catch(() => setState({ kind: 'error' }))
    run()
    window.addEventListener(BAG_EVENT, run)
    return () => {
      latest = -1
      window.removeEventListener(BAG_EVENT, run)
    }
  }, [attempt])

  const change = (variantId: string, quantity: number) => writeBag(setQuantity(readBag(), variantId, quantity))

  return (
    <div className="grid gap-5">
      {removed && <p role="status" className="rounded-chip border border-mist bg-paper p-3">{words.removed}</p>}

      {state.kind === 'loading' && <p role="status" className="text-storm">{words.loading}</p>}

      {state.kind === 'error' && (
        <div role="alert" className="grid justify-items-start gap-3">
          <p>{words.error}</p>
          <button type="button" className={quietButton} onClick={() => setAttempt((a) => a + 1)}>{words.retry}</button>
        </div>
      )}

      {state.kind === 'empty' && (
        <div className="grid justify-items-start gap-4">
          <p>{words.empty}</p>
          <Link href={`/${lang}/workbooks`} className={quietButton}>{words.browse}</Link>
        </div>
      )}

      {state.kind === 'ok' && (
        <>
          <ul className="grid gap-4">
            {state.quote.lines.map((l) => (
              <li key={l.variantId} className="grid gap-2 border-b border-mist pb-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{l.title}</p>
                    <p className="text-storm">{words.formats[l.format]}{l.style && ` · ${words.styles[l.style]}`}</p>
                  </div>
                  <p className="font-semibold tabular-nums">{formatInr(l.linePaise)}</p>
                </div>
                <div className="flex items-center justify-between gap-3">
                  {l.format === 'hardcopy' ? (
                    <div role="group" aria-label={`${words.quantity}: ${l.title}`} className="flex items-center gap-1">
                      <button type="button" className={`${quietButton} !min-h-10 !px-4 disabled:opacity-50`} aria-label={`${words.decrease}: ${l.title}`} disabled={l.quantity <= 1} onClick={() => change(l.variantId, l.quantity - 1)}>−</button>
                      <span className="min-w-8 text-center font-semibold tabular-nums">{l.quantity}</span>
                      <button type="button" className={`${quietButton} !min-h-10 !px-4 disabled:opacity-50`} aria-label={`${words.increase}: ${l.title}`} disabled={l.quantity >= 10} onClick={() => change(l.variantId, l.quantity + 1)}>+</button>
                    </div>
                  ) : (
                    <span className="text-storm">× 1</span>
                  )}
                  <button type="button" className="font-semibold text-slate underline underline-offset-2" aria-label={`${words.remove} ${l.title}`} onClick={() => writeBag(removeLine(readBag(), l.variantId))}>
                    {words.remove}
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 tabular-nums">
            <dt>{words.subtotal}</dt>
            <dd className="text-right">{formatInr(state.quote.subtotalPaise)}</dd>
            <dt>{words.shipping}</dt>
            <dd className="text-right">{state.quote.shippingPaise ? formatInr(state.quote.shippingPaise) : words.noShipping}</dd>
            <dt className="text-lg font-extrabold">{words.total}</dt>
            <dd className="text-right text-lg font-extrabold">{formatInr(state.quote.totalPaise)}</dd>
          </dl>

          <Link href={`/${lang}/checkout`} className={`${primaryButton} w-full`}>{words.checkout}</Link>
        </>
      )}
    </div>
  )
}
