import type { Copy } from '@/content/copy'
import type { Format, Style } from '@/lib/catalogue/buy-box'
import { formatInr } from '@/lib/money'

type Words = Copy['checkout'] & { formats: Record<Format, string>; styles: Record<Style, string> }
type Line = { title: string; format: Format; style: Style | null; quantity: number; linePaise: number }
type Priced = { lines: Line[]; subtotalPaise: number; shippingPaise: number; totalPaise: number }

// The order as the server priced it, read-only (checkout and the order page). Changes happen in the bag.
export function Summary({ quote, words }: { quote: Priced; words: Words }) {
  return (
    <section aria-labelledby="summary-title" className="grid gap-4 rounded-card border border-mist bg-paper-2 p-5">
      <h2 id="summary-title" className="text-xl font-extrabold">{words.summaryTitle}</h2>
      <ul className="grid gap-3">
        {quote.lines.map((l, i) => (
          <li key={i} className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold">{l.title}</p>
              <p className="text-storm">
                {words.formats[l.format]}
                {l.style && ` · ${words.styles[l.style]}`} · × {l.quantity}
              </p>
            </div>
            <p className="font-semibold tabular-nums">{formatInr(l.linePaise)}</p>
          </li>
        ))}
      </ul>
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 border-t border-mist pt-3 tabular-nums">
        <dt>{words.subtotal}</dt>
        <dd className="text-right">{formatInr(quote.subtotalPaise)}</dd>
        <dt>{words.shipping}</dt>
        <dd className="text-right">{quote.shippingPaise ? formatInr(quote.shippingPaise) : words.noShipping}</dd>
        <dt className="text-lg font-extrabold">{words.total}</dt>
        <dd className="text-right text-lg font-extrabold">{formatInr(quote.totalPaise)}</dd>
      </dl>
    </section>
  )
}
