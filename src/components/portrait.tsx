import Image from 'next/image'

import type { Copy } from '@/content/copy'

import art from './home/art/artist-of-your-life.webp'

// Maimoon's portrait, 4:5. Until one is uploaded in admin, a drawing of hers stands in, marked as hers.
export function Portrait({ portrait, copy, sizes, small = false, priority = false }: { portrait: { url: string; alt: string } | null; copy: Copy; sizes: string; small?: boolean; priority?: boolean }) {
  return (
    <div className="relative aspect-[4/5] overflow-hidden rounded-card">
      <Image src={portrait?.url ?? art} alt={portrait?.alt ?? copy.heroColumns.art.artistOfYourLife} fill priority={priority} sizes={sizes} className="object-cover" />
      {!portrait && !small && <span className="absolute bottom-3 left-3 rounded-chip bg-sun px-2 py-0.5 text-[0.8125rem] font-semibold text-ink">{copy.heroColumns.byMaimoon}</span>}
    </div>
  )
}
