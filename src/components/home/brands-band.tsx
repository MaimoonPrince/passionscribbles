import { ArrowRight } from 'lucide-react'
import Link from 'next/link'

import type { Copy } from '@/content/copy'
import type { BrandLine } from '@/lib/content/brands'
import type { Locale } from '@/lib/i18n'

import { SectionHeading } from './accents'
import { section, wrap } from './styles'

// Each brand in its own colour, as its header pill (D-048): text that passes 4.5:1 on that colour in both themes.
const LOOK: Record<BrandLine['key'], string> = { passionScribbles: 'bg-sun text-ink', mpTutoringAcademy: 'bg-blue text-cream', modernKannamma: 'bg-lilac text-ink' }

// The three brands band (docs/08 section 6.10), on the home and About pages. Lines from admin → About page, else a standard one.
export function BrandsBand({ lang, copy, brands }: { lang: Locale; copy: Copy; brands: BrandLine[] }) {
  const standard = { passionScribbles: copy.home.heroLine, mpTutoringAcademy: copy.comingSoon.mpTutoringAcademy, modernKannamma: copy.comingSoon.modernKannamma }
  return (
    <section data-section className={section}>
      <div className={wrap}>
        <SectionHeading className="mb-8" swash="bg-mint">{copy.about.brandsHeading}</SectionHeading>
        <ul className="grid gap-4 md:grid-cols-3">
          {brands.map((b) => (
            <li key={b.key}>
              <Link href={b.href} className={`group flex h-full flex-col gap-3 rounded-card p-6 transition-transform duration-[240ms] hover:-translate-y-1 ${LOOK[b.key]}`}>
                <span className="text-xl font-extrabold">{b.name}</span>
                <span lang={b.line && b.line.lang !== lang ? b.line.lang : undefined}>{b.line?.value ?? standard[b.key]}</span>
                <ArrowRight aria-hidden className="mt-auto size-5 transition-transform duration-[240ms] group-hover:translate-x-[3px]" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
