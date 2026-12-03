import { notFound } from 'next/navigation'

import { Listing } from '@/components/listing/listing'
import { isLocale } from '@/lib/i18n'

export const dynamic = 'force-dynamic'

// /[lang]/courses: the listing at full page with the "courses" tab selected, or "drawing" with ?subject=drawing
// (the header's Drawing link, D-053); switching tabs updates the address.
export default async function Page({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<{ subject?: string | string[] }> }) {
  const [{ lang }, { subject }] = await Promise.all([params, searchParams])
  if (!isLocale(lang)) notFound()
  return <Listing lang={lang} initial={subject === 'drawing' ? 'drawing' : 'courses'} navigate headingLevel="h1" />
}
