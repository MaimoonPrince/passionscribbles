import { ArrowRight } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

import { HeroColumn } from '@/components/home/hero-columns'
import { HeroColumnsWatch } from '@/components/home/hero-columns-watch'
import { HeroEffects } from '@/components/home/hero-effects'
import { primaryButton } from '@/components/ui/button-styles'
import type { Copy } from '@/content/copy'
import type { HeroItem } from '@/lib/content/hero-columns'

// The night hero (docs/08 sections 6.2 and 7; D-049). Maimoon's finished lettering, traced from her video
// by scripts/lettering/build-lettering.mjs, is a plain picture painted before any JavaScript: it is the
// page's LCP image, and with Lite mode, reduced motion or no JavaScript it is the whole hero. The name
// itself is the page's <h1> (on the home page), so the picture has an empty alt. With full motion,
// HeroEffects later writes the lettering over a faint copy of this still (a tracing guide for her pen).
// Beside it, two moving columns of pictures (D-055): handwriting on the left, drawings on the right;
// on phones, a row above the lettering and a row below the buttons.
export const LETTERING = { width: 1490, height: 923 } // public/lettering/*.webp
type Columns = { handwriting: HeroItem[]; drawings: HeroItem[] }
export function HeroLettering({ lang, copy, columns }: { lang: string; copy: Copy; columns: Columns }) {
  return (
    <section
      data-hero
      className="relative mx-3 grid gap-y-5 overflow-hidden rounded-card bg-night py-4 text-cream md:grid-cols-[minmax(150px,min(22%,300px))_minmax(0,1fr)_minmax(150px,min(22%,300px))] md:gap-x-6 md:px-6 md:py-0"
    >
      <HeroColumn side="handwriting" items={columns.handwriting} copy={copy} />
      <div className="relative px-4 md:px-0 md:py-[clamp(24px,4vw,56px)]">
        <div data-stage className="group relative mx-auto aspect-[1490/923] max-w-[760px]">
          <Image
            src="/lettering/lettering-still.webp"
            alt=""
            width={LETTERING.width}
            height={LETTERING.height}
            preload
            fetchPriority="high"
            unoptimized
            sizes="(min-width: 1180px) 760px, (min-width: 768px) 56vw, 100vw"
            className="absolute inset-0 size-full transition-opacity duration-500 group-data-[live]:opacity-[0.13]"
          />
        </div>
        <div className="mt-[clamp(4px,1vw,12px)] text-center">
          <p className="mx-auto mb-6 max-w-[40ch] text-[clamp(1.125rem,1.8vw,1.375rem)] font-medium">{copy.home.heroLine}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href={`/${lang}/workbooks`} className={primaryButton}>
              {copy.home.heroCta1}
              <ArrowRight aria-hidden className="size-[18px] shrink-0" />
            </Link>
            <Link
              href={`/${lang}/courses`}
              className="inline-flex min-h-12 items-center justify-center rounded-pill border border-cream/25 bg-dusk px-[22px] py-2 text-center font-semibold leading-tight text-cream transition-colors duration-200 hover:bg-night"
            >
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
