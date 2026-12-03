import { ArrowRight } from 'lucide-react'
import Link from 'next/link'

import { Placeholder } from '@/components/placeholder'
import { primaryButton, quietButton } from '@/components/ui/button-styles'
import type { Copy } from '@/content/copy'

// The hero at its finished state, as in docs/mockups/home-v2.html. Until the handwriting recording
// exists (R2, paused), the written name is a labelled placeholder: never a script font or drawn paths.
export function HeroStill({ lang, copy }: { lang: string; copy: Copy }) {
  return (
    <section className="ruled relative min-h-[calc(100svh-88px)] py-12 sm:py-[72px]">
      {/* the single margin line of a ruled notebook page */}
      <div aria-hidden className="pointer-events-none absolute inset-y-0 left-[27px] w-px bg-line sm:left-[55px]" />
      <div className="mx-auto max-w-[1200px] pl-11 pr-4 sm:pl-20">
        <Placeholder label={copy.placeholder.handwriting} ratio="3:2" className="mb-7 max-h-[280px] max-w-[940px] !aspect-auto h-[clamp(150px,24vw,280px)]" />
        <p className="mb-7 max-w-[62ch] text-[clamp(1.125rem,1.8vw,1.375rem)] font-medium">{copy.home.heroLine}</p>
        <div className="flex flex-wrap gap-3">
          <Link href={`/${lang}/workbooks`} className={primaryButton}>
            {copy.home.heroCta1}
            <ArrowRight aria-hidden className="size-[18px] shrink-0" />
          </Link>
          <Link href={`/${lang}/courses`} className={quietButton}>
            {copy.home.heroCta2}
          </Link>
        </div>
        {/* The rating row is not rendered: no real rating exists yet (docs/05 section 7.2). */}
      </div>
    </section>
  )
}
