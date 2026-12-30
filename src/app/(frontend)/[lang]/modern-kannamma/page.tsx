import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import ribbon from '@/components/brands/photos/ribbon.webp'
import sewingMachine from '@/components/brands/photos/sewing-machine.webp'
import silkDress from '@/components/brands/photos/silk-dress.webp'
import { ComingSoon } from '@/components/shell/coming-soon'
import { getCopy } from '@/content/copy'
import { getPage } from '@/lib/content/pages'
import { getPublicSettings } from '@/lib/get-public-settings'
import { isLocale } from '@/lib/i18n'

export const dynamic = 'force-dynamic'

// Hidden from search engines until it has real content (docs/05 section 6.3).
export const metadata: Metadata = { robots: { index: false, follow: true } }

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  const copy = getCopy(lang)
  const { whatsappNumber } = await getPublicSettings()
  const sentence = (await getPage(lang, 'modern-kannamma'))?.sentence ?? { value: copy.comingSoon.modernKannamma, lang }

  return (
    <ComingSoon
      lang={lang}
      copy={copy}
      name={copy.brands.modernKannamma}
      sentence={sentence}
      whatsappNumber={whatsappNumber}
      photos={[
        { image: silkDress, alt: copy.comingSoon.photos.silkDress },
        { image: sewingMachine, alt: copy.comingSoon.photos.sewingMachine },
        { image: ribbon, alt: copy.comingSoon.photos.ribbon },
      ]}
    />
  )
}
