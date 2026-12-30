import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { StoryCards } from '@/components/content/story-cards'
import { PairSlider } from '@/components/content/testimonial-views'
import { WorkTile } from '@/components/content/work-tile'
import { HeroColumn } from '@/components/home/hero-columns'
import { en } from '@/content/copy/en'
import { toStudentImage } from '@/lib/catalogue/load-product'
import { toColumnItem } from '@/lib/content/hero-columns'
import { toPublicTestimonial } from '@/lib/content/testimonials'

// Next.js keeps the copies it resizes (/_next/image) for hours, so a withdrawn picture could linger
// there. Students' pictures must come straight from /api/media/file, where the consent is checked.
afterEach(cleanup)
const consent = { mayShow: 'work', where: 'website', withdrawnOn: null } as const
const picture = { url: '/api/media/file/big.webp', alt: 'Neat cursive', whose: 'student', sizes: { card: { url: '/api/media/file/small.webp' } } }
const sources = (ui: React.ReactElement) => [...render(ui).container.querySelectorAll('img')].map((i) => [i.getAttribute('src'), i.getAttribute('srcset')])
const testimonial = (over: object) => toPublicTestimonial({ id: 1, kind: 'quote', quote: 'Lovely', published: true, consent, ...over }, 'en', {})!
const direct = ['/api/media/file/small.webp', null]

describe("students' pictures", () => {
  it('use the small copy, or the picture itself when it is already small', () => {
    expect(toStudentImage(picture)).toEqual({ url: '/api/media/file/small.webp', alt: 'Neat cursive' })
    expect(toStudentImage({ ...picture, sizes: { card: { url: null } } })?.url).toBe('/api/media/file/big.webp')
    expect(toStudentImage(null)).toBeNull()
  })

  it('skip the resizing cache on story cards, sliders and the works gallery', () => {
    expect(sources(<StoryCards copy={en} lang="en" stories={[testimonial({ work: picture })]} />)).toContainEqual(direct)
    expect(sources(<PairSlider copy={en} t={testimonial({ kind: 'before-after', before: picture, after: picture })} />)).toEqual([direct, direct])
    expect(sources(<WorkTile url={testimonial({ kind: 'work', work: picture }).work!.url} alt="a" caption="" openLabel="Open" closeLabel="Close" />)).toEqual([direct, direct])
  })

  it("skip it in the hero columns too, while Maimoon's own still use it", () => {
    const column = (owner: 'own' | 'student', whose: string) => toColumnItem({ id: owner, image: { ...picture, whose }, label: 'after', owner, consent })!
    const shown = sources(<HeroColumn side="handwriting" copy={en} items={[column('student', 'student'), column('own', 'ours')]} />)
    expect(shown[0]).toEqual(direct)
    expect(shown[1][0]).toContain('/_next/image')
  })
})
