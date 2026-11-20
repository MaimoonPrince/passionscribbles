import { notFound } from 'next/navigation'

import { Listing } from '@/components/listing/listing'
import { isLocale } from '@/lib/i18n'

export const dynamic = 'force-dynamic'

// /[lang]/courses: the listing at full page with the "courses" tab selected; switching tabs updates the address.
export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  return <Listing lang={lang} initial="courses" navigate headingLevel="h1" />
}
