import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import calligraphyBooks from '@/components/brands/photos/calligraphy-books.webp'
import desk from '@/components/brands/photos/desk.webp'
import workbookStack from '@/components/brands/photos/workbook-stack.webp'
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
  const sentence = (await getPage(lang, 'mp-tutoring-academy'))?.sentence ?? { value: copy.comingSoon.mpTutoringAcademy, lang }

  return (
    <ComingSoon
      lang={lang}
      copy={copy}
      name={copy.brands.mpTutoringAcademy}
      sentence={sentence}
      whatsappNumber={whatsappNumber}
      photos={[
        { image: desk, alt: copy.comingSoon.photos.desk },
        { image: calligraphyBooks, alt: copy.comingSoon.photos.calligraphyBooks },
        { image: workbookStack, alt: copy.comingSoon.photos.workbookStack },
      ]}
    />
  )
}
