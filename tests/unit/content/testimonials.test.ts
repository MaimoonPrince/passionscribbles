import { describe, expect, it } from 'vitest'

import { toPublicTestimonial, type TestimonialDoc } from '@/lib/content/testimonials'

// What the website may show of a testimonial (plan R7 step 5): checked against its consent again at
// read time, and picked field by field.
const doc = (over: Partial<TestimonialDoc> = {}): TestimonialDoc => ({
  id: 9,
  kind: 'before-after',
  label: 'Aadhya Grade 4, Nov 2026',
  quote: 'Her letters are even now.',
  firstName: 'Aadhya',
  area: 'Anna Nagar',
  grade: 'Grade 4',
  showsFace: false,
  published: true,
  course: { title: 'Cursive Club', slug: 'cursive-club' },
  product: null,
  before: { url: '/api/media/file/b.jpg', alt: 'Before' },
  after: { url: '/api/media/file/a.jpg', alt: 'After' },
  consent: { mayShow: 'work-first-name', where: 'website', withdrawnOn: null, parentOrAdultName: 'Priya Raman', contact: '919876543210' },
  ...over,
})

describe('toPublicTestimonial', () => {
  it('shows the agreed fields and nothing else: no internal label, no consent details', () => {
    const t = toPublicTestimonial(doc(), 'en', { quote: 'Her letters are even now.', grade: 'Grade 4' })
    expect(t).toEqual({
      id: 9,
      kind: 'before-after',
      quote: { value: 'Her letters are even now.', lang: 'en' },
      firstName: 'Aadhya',
      area: 'Anna Nagar',
      grade: { value: 'Grade 4', lang: 'en' },
      course: { title: 'Cursive Club', slug: 'cursive-club' },
      before: { url: '/api/media/file/b.jpg', alt: 'Before' },
      after: { url: '/api/media/file/a.jpg', alt: 'After' },
    })
    expect(JSON.stringify(t)).not.toMatch(/Priya|9876543210|Nov 2026|mayShow/)
  })

  it.each([
    ['consent withdrawn', { consent: { mayShow: 'face' as const, where: 'both' as const, withdrawnOn: '2026-11-20' } }],
    ['no consent', { consent: null }],
    ['consent for social media only', { consent: { mayShow: 'face' as const, where: 'social' as const, withdrawnOn: null } }],
    ['a name beyond a work-only consent', { consent: { mayShow: 'work' as const, where: 'website' as const, withdrawnOn: null } }],
    ['not published', { published: false }],
  ])('%s: never shown', (_name, over) => {
    expect(toPublicTestimonial(doc(over as Partial<TestimonialDoc>), 'en', {})).toBeNull()
  })

  it('Tamil page with only English words: the quote is marked as English', () => {
    const t = toPublicTestimonial(doc({ quote: '' }), 'ta', { quote: 'Her letters are even now.' })
    expect(t?.quote).toEqual({ value: 'Her letters are even now.', lang: 'en' })
  })

  it('a pair missing a photo is shown as words only', () => {
    const t = toPublicTestimonial(doc({ after: null }), 'en', {})
    expect(t?.before).toBeNull()
    expect(t?.after).toBeNull()
  })
})
