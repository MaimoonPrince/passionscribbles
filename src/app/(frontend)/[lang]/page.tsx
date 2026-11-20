import { notFound } from 'next/navigation'

import { Listing } from '@/components/listing/listing'
import { getCopy } from '@/content/copy'
import { isLocale } from '@/lib/i18n'

export const dynamic = 'force-dynamic'

// Home, so far: the listing (R3). The handwriting hero (R2) and the other home sections (R4) come later.
export default async function HomePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  const copy = getCopy(lang)
  return (
    <>
      <h1 className="sr-only">{copy.home.h1}</h1>
      <Listing lang={lang} initial="workbooks" navigate={false} />
    </>
  )
}
