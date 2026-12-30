import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ArtPrint } from '@/components/gallery/art-print'
import { GALLERY } from '@/components/gallery/pieces'
import { SectionHeading } from '@/components/home/accents'
import { section, wrap } from '@/components/home/styles'
import { getCopy } from '@/content/copy'
import { getPublicSettings } from '@/lib/get-public-settings'
import { isLocale } from '@/lib/i18n'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params
  if (!isLocale(lang)) return {}
  const w = getCopy(lang).gallery
  return { title: `${w.title} · Passion Scribbles`, description: w.intro }
}

const TAPE = ['bg-sun', 'bg-lilac', 'bg-mint', 'bg-blush', 'bg-coral']
const TOP = [0, 5] // the first painting of each column on a phone: loaded at once, the rest near the screen

// Art & Gifts (docs/10 step 5, D-065): Maimoon's own paintings, lettering and framed verses, each with an
// "Ask on WhatsApp" button and no price. The number comes from Settings.
export default async function ArtAndGiftsPage({ params }: Props) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  const w = getCopy(lang).gallery
  const { whatsappNumber } = await getPublicSettings()

  return (
    <div className={`${section} ${wrap}`}>
      <SectionHeading as="h1" className="mb-6">{w.title}</SectionHeading>
      <p className="max-w-[56ch] text-lg text-fg-2">
        {w.intro} {whatsappNumber && w.invite}
      </p>
      {(Object.keys(GALLERY) as (keyof typeof GALLERY)[]).map((group) => (
        <section key={group} aria-labelledby={group} className="mt-14">
          <h2 id={group} className="mb-6 text-[clamp(1.5rem,3vw,2.25rem)] font-extrabold leading-tight text-fg">{w.groups[group]}</h2>
          <ul className="columns-2 gap-4 sm:gap-7 lg:columns-3">
            {GALLERY[group].map(([key, image], i) => (
              <ArtPrint key={key} id={`art-${key}`} title={w.pieces[key]} image={image} tape={TAPE[i % TAPE.length]} whatsappNumber={whatsappNumber} first={group === 'paintings' && TOP.includes(i)} words={w} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
