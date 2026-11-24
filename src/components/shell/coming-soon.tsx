import { ArrowLeft, MessageCircle } from 'lucide-react'
import Link from 'next/link'

import { primaryButton, quietButton } from '@/components/ui/button-styles'
import type { Copy } from '@/content/copy'
import type { Localized } from '@/lib/content/localize'
import type { Locale } from '@/lib/i18n'

type Props = { lang: Locale; copy: Copy; name: string; sentence: Localized<string>; whatsappNumber: string | null }

// One screen for each sister brand (docs/05 section 6.3; D-015). They become separate sites later.
export function ComingSoon({ lang, copy, name, sentence, whatsappNumber }: Props) {
  return (
    <section className="ruled mx-3 my-6 flex min-h-[calc(100svh-220px)] items-center rounded-card">
      <div className="mx-auto w-full max-w-[1200px] px-5 py-16 sm:px-10">
        <h1 className="mb-4 text-[clamp(2rem,5.2vw,4rem)] font-extrabold leading-[1.05] tracking-[-0.02em] text-slate">{name}</h1>
        <p lang={sentence.lang === lang ? undefined : sentence.lang} className="mb-2 max-w-[62ch] text-[clamp(1.125rem,1.8vw,1.375rem)] font-medium">
          {sentence.value}
        </p>
        <p className="mb-8 text-storm">{copy.comingSoon.onItsWay}</p>
        <div className="flex flex-wrap gap-3">
          {whatsappNumber && (
            <a href={`https://wa.me/${whatsappNumber}`} rel="noopener noreferrer" target="_blank" className={primaryButton}>
              <MessageCircle aria-hidden className="size-[18px]" />
              {copy.comingSoon.whatsapp}
            </a>
          )}
          <Link href={`/${lang}`} className={quietButton}>
            <ArrowLeft aria-hidden className="size-[18px]" />
            {copy.comingSoon.back}
          </Link>
        </div>
      </div>
    </section>
  )
}
