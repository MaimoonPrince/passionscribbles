import { PairSlider, PlaceholderPair } from '@/components/content/testimonial-views'
import { WorkTile } from '@/components/content/work-tile'
import { WorksTabs } from '@/components/content/works-tabs'
import { Placeholder } from '@/components/placeholder'
import type { Copy } from '@/content/copy'
import type { PublicTestimonial } from '@/lib/content/testimonials'

// Our students' work (D-056, D-057), on the home page and Student Results: Handwriting (before/after
// pairs and single pages) and Drawing. Only testimonials that passed the consent check reach here;
// an empty tab shows six marked placeholders.
export function WorksGallery({ copy, items, limit }: { copy: Copy; items: PublicTestimonial[]; limit?: number }) {
  const w = copy.works
  const pairs = items.filter((t) => t.kind === 'before-after' && t.before && t.after)
  const pages = (subject: 'handwriting' | 'drawing') => items.filter((t) => t.kind === 'work' && t.subject === subject && t.work)
  const handwriting = [...pairs, ...pages('handwriting')].slice(0, limit)
  const drawing = pages('drawing').slice(0, limit)

  const tile = (t: PublicTestimonial) =>
    t.work ? (
      <WorkTile key={t.id} url={t.work.url} alt={t.work.alt || copy.flip.workAlt} caption={[t.firstName, t.grade?.value].filter(Boolean).join(' · ')} openLabel={w.open} closeLabel={w.close} />
    ) : (
      <div key={t.id} className="mb-4 break-inside-avoid">
        <PairSlider t={t} copy={copy} />
      </div>
    )
  const columns = 'columns-2 gap-4 lg:columns-3'

  return (
    <WorksTabs
      label={w.tabsLabel}
      labels={{ handwriting: w.handwriting, drawing: w.drawing }}
      counts={{ handwriting: handwriting.length, drawing: drawing.length }}
      panels={{
        handwriting: (
          <div className={columns}>
            {handwriting.length
              ? handwriting.map(tile)
              : Array.from({ length: 6 }, (_, i) => (
                  <div key={i} className="mb-4 break-inside-avoid">
                    <PlaceholderPair copy={copy} />
                  </div>
                ))}
          </div>
        ),
        drawing: (
          <div className={columns}>
            {drawing.length
              ? drawing.map(tile)
              : Array.from({ length: 6 }, (_, i) => <Placeholder key={i} label={w.drawingPlaceholder} ratio="4:5" className="mb-4 break-inside-avoid" />)}
          </div>
        ),
      }}
    />
  )
}
