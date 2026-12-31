import { ArrowLeft, MessageCircle } from 'lucide-react'
import Image, { type StaticImageData } from 'next/image'
import Link from 'next/link'

import { primaryButton, quietButton } from '@/components/ui/button-styles'
import type { Copy } from '@/content/copy'
import type { Localized } from '@/lib/content/localize'
import type { Locale } from '@/lib/i18n'

type Props = { lang: Locale; copy: Copy; name: string; sentence: Localized<string>; whatsappNumber: string | null; photos: { image: StaticImageData; alt: string }[] }

const TAPE = ['bg-sun', 'bg-blush', 'bg-lilac']

// One screen for each sister brand (docs/05 section 6.3; D-015). They become separate sites later.
export function ComingSoon({ lang, copy, name, sentence, whatsappNumber, photos }: Props) {
  return (
    <section className="ruled mx-3 my-6 flex min-h-[calc(100svh-220px)] items-center rounded-card">
      <div className="mx-auto grid w-full max-w-[1200px] items-center gap-12 px-5 py-16 sm:px-10 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <h1 className="mb-4 text-[clamp(2rem,5.2vw,4rem)] font-extrabold leading-[1.05] tracking-[-0.02em] text-fg">{name}</h1>
          <p lang={sentence.lang === lang ? undefined : sentence.lang} className="mb-2 max-w-[62ch] text-[clamp(1.125rem,1.8vw,1.375rem)] font-medium">
            {sentence.value}
          </p>
          <p className="mb-8 text-fg-2">{copy.comingSoon.onItsWay}</p>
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
        <ul className="grid grid-cols-3 gap-3 sm:gap-5">
          {photos.map(({ image, alt }, i) => (
            <li key={alt} className="relative rounded-chip bg-paper p-1.5 pb-3 shadow-card odd:-rotate-2 even:translate-y-4 even:rotate-1 sm:p-2.5 sm:pb-5">
              <span aria-hidden className={`absolute -top-3 left-1/2 z-10 h-5 w-10 -translate-x-1/2 -rotate-3 opacity-90 sm:h-6 sm:w-16 ${TAPE[i % 3]}`} />
              <Image src={image} alt={alt} sizes="(min-width: 1024px) 200px, 30vw" className="h-auto w-full rounded-[6px]" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
