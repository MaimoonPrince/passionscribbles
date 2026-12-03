import { ArrowRight } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

import { HeroEffects } from '@/components/home/hero-effects'
import { primaryButton } from '@/components/ui/button-styles'
import type { Copy } from '@/content/copy'

// The night hero (docs/08 sections 6.2 and 7; D-049). Maimoon's finished lettering, traced from her video
// by scripts/lettering/build-lettering.mjs, is a plain picture painted before any JavaScript: it is the
// page's LCP image, and with Lite mode, reduced motion or no JavaScript it is the whole hero. The name
// itself is the page's <h1> (on the home page), so the picture has an empty alt. With full motion,
// HeroEffects later writes the lettering over a faint copy of this still (a tracing guide for her pen).
export const LETTERING = { width: 1490, height: 923 } // public/lettering/*.webp
export function HeroLettering({ lang, copy }: { lang: string; copy: Copy }) {
  return (
    <section data-hero className="relative mx-3 overflow-hidden rounded-card bg-night pb-[clamp(40px,6vw,80px)] pt-[clamp(16px,3vw,40px)] text-cream">
      <div className="relative mx-auto max-w-[1200px] px-4">
        <div data-stage className="group relative mx-auto aspect-[1490/923] max-w-[1100px]">
          <Image
            src="/lettering/lettering-still.webp"
            alt=""
            width={LETTERING.width}
            height={LETTERING.height}
            preload
            fetchPriority="high"
            unoptimized
            sizes="(min-width: 1180px) 1100px, 100vw"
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
      <HeroEffects />
    </section>
  )
}
