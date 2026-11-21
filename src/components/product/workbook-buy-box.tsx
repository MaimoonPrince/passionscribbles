'use client'

import { Check } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRef, useState } from 'react'

import { Placeholder } from '@/components/placeholder'
import { BottomBar } from '@/components/product/bottom-bar'
import { Segmented } from '@/components/product/segmented'
import { primaryButton } from '@/components/ui/button-styles'
import { openBagDrawer, readBag, writeBag } from '@/lib/bag/browser'
import { addLine } from '@/lib/bag/cookie'
import { defaultChoice, formatsOf, pickVariant, stylesFor, type Format, type Style, type Variant } from '@/lib/catalogue/buy-box'
import { formatInr } from '@/lib/money'

type Words = {
  formatLabel: string
  styleLabel: string
  addToBag: string
  added: string
  viewBag: string
  bagFull: string
  toConfirm: string
  backSoon: string
  coverLabel: string
  formats: Record<Format, string>
  styles: Record<Style, string>
}
type Props = { variants: (Variant & { confirmed: boolean })[]; outOfStock: boolean; cover: { url: string; alt: string } | null; promises: string[]; bagHref: string; words: Words }

// The sticky buy box for a workbook (docs/05 7.3). "Add to bag" puts the chosen format in the bag
// cookie (IDs and quantities only); prices are worked out again on the server.
export function WorkbookBuyBox({ variants, outOfStock, cover, promises, bagHref, words }: Props) {
  const [choice, setChoice] = useState(() => defaultChoice(variants))
  const button = useRef<HTMLButtonElement>(null)
  const variant = pickVariant(variants, choice.format, choice.style) as (Variant & { confirmed: boolean }) | undefined
  const styles = stylesFor(variants, choice.format)
  const price = outOfStock || !variant ? words.backSoon : formatInr(variant.pricePaise)
  const canAdd = Boolean(variant) && !outOfStock
  const [status, setStatus] = useState<'added' | 'full' | null>(null)

  function add() {
    if (!variant || outOfStock) return
    const res = addLine(readBag(), variant.id, variant.format)
    if (res.ok) {
      writeBag(res.lines)
      openBagDrawer()
    }
    setStatus(res.ok ? 'added' : 'full')
  }

  return (
    <div id="buy-box" className="grid scroll-mt-24 gap-5 rounded-card border border-mist bg-paper-2 p-5 shadow-card">
      <div className="grid grid-cols-[96px_1fr] items-center gap-4">
        {cover ? (
          <div className="relative aspect-[4/3] overflow-hidden rounded-chip">
            <Image src={cover.url} alt={cover.alt} fill sizes="96px" className="object-cover" />
          </div>
        ) : (
          <Placeholder label={words.coverLabel} ratio="4:3" className="!p-1.5 [&_span]:hidden" />
        )}
        <p className="text-2xl font-extrabold tabular-nums">
          {price}
          {variant && !variant.confirmed && !outOfStock && <span className="block text-[0.8125rem] font-semibold text-storm">{words.toConfirm}</span>}
        </p>
      </div>

      {formatsOf(variants).length > 1 && (
        <Segmented
          label={words.formatLabel}
          options={formatsOf(variants).map((f) => ({ value: f, label: words.formats[f] }))}
          value={choice.format}
          onChange={(format) => {
            setChoice({ format, style: stylesFor(variants, format)[0] ?? null })
            setStatus(null)
          }}
        />
      )}
      {styles.length > 1 && (
        <Segmented
          label={words.styleLabel}
          options={styles.map((s) => ({ value: s, label: words.styles[s] }))}
          value={choice.style}
          onChange={(style: Style) => {
            setChoice((c) => ({ ...c, style }))
            setStatus(null)
          }}
        />
      )}

      <div>
        <button ref={button} type="button" disabled={!canAdd} onClick={add} className={`${primaryButton} w-full disabled:cursor-not-allowed disabled:opacity-60`}>
          {words.addToBag}
        </button>
        <p role="status" className="mt-2 min-h-5 text-sm text-storm">
          {status === 'added' && (
            <>
              {words.added}{' '}
              <Link href={bagHref} className="font-semibold text-slate underline underline-offset-2">
                {words.viewBag}
              </Link>
            </>
          )}
          {status === 'full' && words.bagFull}
        </p>
      </div>

      {promises.length > 0 && (
        <ul className="grid gap-2">
          {promises.map((p, i) => (
            <li key={i} className="flex gap-2">
              <Check aria-hidden className="mt-0.5 size-5 shrink-0 text-steel" />
              <span className="min-w-0">{p}</span>
            </li>
          ))}
        </ul>
      )}
      <BottomBar watch={button} price={price} label={words.addToBag} disabled={!canAdd} onClick={add} />
    </div>
  )
}
