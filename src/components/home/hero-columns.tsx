import Image from 'next/image'

import type { Copy } from '@/content/copy'
import type { HeroItem } from '@/lib/content/hero-columns'

type Side = 'handwriting' | 'drawings'

// One of the hero's moving columns (D-055). Pictures come from admin → Home page and have already
// passed the consent rule (src/lib/content/hero-columns.ts); with too few, marked placeholders show.
// The list is drawn twice so the CSS loop in globals.css has no seam; the copy is hidden from screen
// readers. Phones: a row sliding sideways; from 768px: a column, left drifting up, right drifting down.
export function HeroColumn({ side, items, copy }: { side: Side; items: HeroItem[]; copy: Copy }) {
  const c = copy.heroColumns
  const chip = (label: HeroItem['label']) =>
    ({ before: copy.home.before, after: copy.home.after, handwriting: c.handwriting, drawing: c.drawing })[label]

  const cards = items.length
    ? items.map((item) => (
        <li key={item.id} className="h-full shrink-0 pr-3 md:h-auto md:w-full md:pb-4 md:pr-0">
          <figure className="relative aspect-[3/4] h-full overflow-hidden rounded-card bg-dusk shadow-card md:h-auto md:w-full">
            <Image src={item.url} alt={item.alt} fill loading="lazy" sizes="(min-width: 768px) 300px, 96px" className="object-cover" />
            <figcaption className="absolute bottom-2 left-2 hidden flex-wrap gap-1 md:flex">
              <span className="rounded-chip bg-surface px-2 py-0.5 text-[0.75rem] font-semibold text-fg">{chip(item.label)}</span>
              {item.byMaimoon && <span className="rounded-chip bg-sun px-2 py-0.5 text-[0.75rem] font-semibold text-ink">{c.byMaimoon}</span>}
            </figcaption>
          </figure>
        </li>
      ))
    : Array.from({ length: 8 }, (_, i) => {
        const label = side === 'handwriting' ? c.handwritingSample : c.drawingSample
        return (
          <li key={i} className="h-full shrink-0 pr-3 md:h-auto md:w-full md:pb-4 md:pr-0">
            <div
              data-placeholder={label}
              className={`flex aspect-[3/4] h-full items-end rounded-card p-2.5 md:h-auto md:w-full ${side === 'handwriting' ? 'ruled bg-cream/10' : i % 2 ? 'bg-lilac/25' : 'bg-blush/20'}`}
            >
              <span className="hidden rounded-chip bg-surface px-2 py-0.5 text-[0.75rem] font-semibold text-fg-2 md:inline">
                {label} · {copy.card.toConfirm}
              </span>
            </div>
          </li>
        )
      })

  return (
    <div
      data-column
      role="group"
      aria-label={side === 'handwriting' ? c.handwritingGroup : c.drawingsGroup}
      className="relative h-[128px] overflow-hidden [mask-image:linear-gradient(to_right,transparent,var(--color-ink)_10%,var(--color-ink)_90%,transparent)] md:h-auto md:[mask-image:linear-gradient(to_bottom,transparent,var(--color-ink)_12%,var(--color-ink)_88%,transparent)]"
    >
      <div data-track={side === 'handwriting' ? 'a' : 'b'} className="absolute inset-y-0 left-0 flex w-max md:inset-y-auto md:top-0 md:w-full md:flex-col">
        <ul className="flex h-full md:h-auto md:flex-col">{cards}</ul>
        <ul aria-hidden className="flex h-full md:h-auto md:flex-col">
          {cards}
        </ul>
      </div>
    </div>
  )
}
