import Image from 'next/image'

import { Placeholder } from '@/components/placeholder'
import type { Copy } from '@/content/copy'

export type ReelTile = { url: string; alt: string; kind: 'before' | 'after' }

// Two rows of student handwriting tiles, 320 × 220 (docs/05 section 6.2 item 2). Fewer than 12 real
// tiles keeps the placeholders. Each row's list is rendered three times so the scroll-driven motion
// (section 5) never shows a gap; the copies are hidden from screen readers. The rows sit one copy to
// the left (-33.333%) and the motion layer moves them by --x; with no motion they rest at ±180px.
export function ProofReel({ tiles, copy }: { tiles: ReelTile[]; copy: Copy }) {
  const real = tiles.length >= 12
  const rowOf = (n: 0 | 1): (ReelTile | null)[] => (real ? tiles.filter((_, i) => i % 2 === n) : Array<null>(6).fill(null))

  const tile = (t: ReelTile | null, i: number, row: number) => {
    const kind = t ? t.kind : (i + row) % 2 === 0 ? 'before' : 'after'
    const label = kind === 'before' ? copy.home.before : copy.home.after
    return t ? (
      <figure key={i} className="relative h-[220px] w-[320px] shrink-0 overflow-hidden rounded-card">
        <Image src={t.url} alt={t.alt} fill sizes="320px" className="object-cover" />
        <figcaption className="label absolute bottom-3 left-3 rounded-chip bg-paper-2 px-2 py-0.5">{label}</figcaption>
      </figure>
    ) : (
      <Placeholder key={i} label={`${label} · ${copy.placeholder.studentPage}`} ratio="3:2" className="h-[220px] w-[320px] shrink-0 !aspect-auto" />
    )
  }

  return (
    <section aria-label={copy.home.reelLabel} data-reel className="overflow-hidden pb-[88px] pt-8">
      {([0, 1] as const).map((row) => (
        <div key={row} data-reel-row={row + 1} className={`flex w-max gap-4 in-data-[motion=full]:will-change-transform ${row === 0 ? 'translate-x-[calc(-33.333%+var(--x,-180px))]' : 'mt-4 translate-x-[calc(-33.333%+var(--x,180px))]'}`}>
          {[0, 1, 2].map((copyIndex) => (
            <div key={copyIndex} className="flex gap-4" aria-hidden={copyIndex > 0 || undefined}>
              {rowOf(row).map((t, i) => tile(t, i, row))}
            </div>
          ))}
        </div>
      ))}
    </section>
  )
}
