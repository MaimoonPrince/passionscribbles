import { ArrowRight } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

import { HeroColumn } from '@/components/home/hero-columns'
import { HeroColumnsWatch } from '@/components/home/hero-columns-watch'
import { HeroEffects } from '@/components/home/hero-effects'
import { primaryButton, quietButton } from '@/components/ui/button-styles'
import type { Copy } from '@/content/copy'
import type { HeroItem } from '@/lib/content/hero-columns'

// The painted top section (D-061): a light, sunny ground (dusk in the dark theme) with Maimoon's name for
// the shop, in her own lettering, filled with patches of paint the way she painted "Art is my voice", and
// her butterfly and flowers round it (scripts/hero). The lettering is a plain picture painted before any
// JavaScript: it is the page's LCP image, and with Lite mode, reduced motion or no JavaScript it is the whole
// hero. The name itself is the page's <h1> (on the home page), so the picture has an empty alt. With full
// motion, HeroEffects later writes the lettering over a faint copy of this still (a tracing guide for her pen, gone once the name is written).
// Beside it, two moving columns of pictures (D-055): handwriting on the left, drawings on the right;
// on phones, a row above the lettering and a row below the buttons.
const ART = { width: 1200, height: 743, unoptimized: true } // public/lettering/*.webp
type Columns = { handwriting: HeroItem[]; drawings: HeroItem[] }
export function HeroLettering({ lang, copy, columns }: { lang: string; copy: Copy; columns: Columns }) {
  return (
    <section
      data-hero
      className="relative mx-3 grid gap-y-5 overflow-hidden rounded-card bg-hero py-4 text-fg md:grid-cols-[minmax(150px,min(22%,300px))_minmax(0,1fr)_minmax(150px,min(22%,300px))] md:gap-x-6 md:px-6 md:py-0"
    >
      <HeroColumn side="handwriting" items={columns.handwriting} copy={copy} />
      <div className="relative px-4 md:px-0 md:py-[clamp(24px,4vw,56px)]">
        <div data-stage className="group relative mx-auto aspect-[1490/923] max-w-[760px]">
          <Image {...ART} alt="" src="/lettering/garland.webp" loading="lazy" fetchPriority="low" className="absolute inset-0 size-full" />
          <Image
            {...ART}
            alt=""
            src="/lettering/lettering-still.webp"
            preload
            fetchPriority="high"
            sizes="(min-width: 1180px) 760px, (min-width: 768px) 56vw, 100vw"
            className="absolute inset-0 size-full transition-opacity duration-500 group-data-[live]:opacity-[0.13] group-data-[live]:group-data-[written]:opacity-0"
          />
        </div>
        <div className="mt-[clamp(4px,1vw,12px)] text-center">
          <p className="mx-auto mb-6 max-w-[40ch] text-[clamp(1.125rem,1.8vw,1.375rem)] font-medium">{copy.home.heroLine}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href={`/${lang}/workbooks`} className={primaryButton}>
              {copy.home.heroCta1}
              <ArrowRight aria-hidden className="size-[18px] shrink-0" />
            </Link>
            <Link href={`/${lang}/courses`} className={quietButton}>
              {copy.home.heroCta2}
            </Link>
          </div>
          {/* The rating row is not rendered: no real rating exists yet (docs/08 section 6.2). */}
        </div>
      </div>
      <HeroColumn side="drawings" items={columns.drawings} copy={copy} />
      <HeroColumnsWatch />
      <HeroEffects />
    </section>
  )
}
