import { Accent, SectionHeading } from '@/components/home/accents'
import { ListingCard } from '@/components/listing/listing-card'
import { ListingTabs, type Tab } from '@/components/listing/listing-tabs'
import { getCopy } from '@/content/copy'
import { getListing, type CardData } from '@/lib/catalogue/load'
import type { Locale } from '@/lib/i18n'

type Props = { lang: Locale; initial: Tab; navigate: boolean; headingLevel?: 'h1' | 'h2' }

// The listing (docs/05 section 7): heading, tabs with real counts, and a 1/2/3-column grid of cards.
export async function Listing({ lang, initial, navigate, headingLevel = 'h2' }: Props) {
  const copy = getCopy(lang)
  const { workbooks, courses, drawing } = await getListing(lang)

  const grid = (cards: CardData[], empty: string) =>
    cards.length === 0 ? (
      <p className="text-fg-2">{empty}</p>
    ) : (
      <div className="grid grid-cols-1 gap-5 min-[720px]:grid-cols-2 min-[1100px]:grid-cols-3">
        {cards.map((card) => (
          // Card titles sit one level below the listing heading (h1 page → h2 cards; home h2 → h3).
          <ListingCard key={card.key} card={card} priceNote={copy.card.priceMayChange} titleAs={headingLevel === 'h1' ? 'h2' : 'h3'} />
        ))}
      </div>
    )

  return (
    <section className="py-16 sm:py-[88px]">
      <div className="mx-auto max-w-[1200px] px-4">
        <div className="mb-7 flex items-end justify-between gap-6">
          <SectionHeading as={headingLevel}>{copy.listing.heading}</SectionHeading>
          <Accent name="sprig" className="hidden w-[clamp(180px,20vw,250px)] shrink-0 md:block" />
        </div>
        <ListingTabs
          lang={lang}
          initial={initial}
          navigate={navigate}
          label={copy.listing.heading}
          labels={{ workbooks: copy.listing.workbooks, courses: copy.listing.courses, drawing: copy.listing.drawing }}
          counts={{ workbooks: workbooks.length, courses: courses.length, drawing: drawing.length }}
          panels={{
            workbooks: grid(workbooks, copy.listing.emptyWorkbooks),
            courses: grid(courses, copy.listing.emptyCourses),
            drawing: grid(drawing, copy.listing.emptyDrawing),
          }}
        />
      </div>
    </section>
  )
}
