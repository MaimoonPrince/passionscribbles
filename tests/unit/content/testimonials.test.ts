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
      work: null,
      subject: null,
      review: null,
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

  it('a pair carries no review or work fields, even when the database filled in their defaults', () => {
    const t = toPublicTestimonial(doc({ source: 'google', subject: 'handwriting', stars: 5 }), 'en', {})
    expect(t?.review).toBeNull()
    expect(t?.subject).toBeNull()
    expect(t?.work).toBeNull()
  })
})

// D-056: reviews and pictures of students' work follow the same consent rule as every testimonial.
describe('toPublicTestimonial: reviews and students\' work', () => {
  const consent = { mayShow: 'work-first-name' as const, where: 'website' as const, withdrawnOn: null }
  const review = (over: Partial<TestimonialDoc> = {}) =>
    doc({ kind: 'review', quote: 'Lovely classes.', before: null, after: null, course: null, source: 'google', stars: 5, reviewedOn: '2026-11-30T00:00:00.000Z', sourceLink: 'https://g.page/r/abc/review', consent, ...over })
  const work = (over: Partial<TestimonialDoc> = {}) =>
    doc({ kind: 'work', quote: null, before: null, after: null, subject: 'drawing', work: { url: '/api/media/file/w.jpg', alt: 'A peacock' }, consent, ...over })

  it('a review shows its words, stars, source, date and Google link', () => {
    expect(toPublicTestimonial(review(), 'en', { quote: 'Lovely classes.' })?.review).toEqual({
      source: 'google',
      stars: 5,
      reviewedOn: '2026-11-30T00:00:00.000Z',
      link: 'https://g.page/r/abc/review',
    })
  })

  it.each([
    ['no consent', { consent: null }],
    ['consent withdrawn', { consent: { ...consent, withdrawnOn: '2026-12-01' } }],
    ['consent for social media only', { consent: { ...consent, where: 'social' as const } }],
  ])('a review with %s is never shown', (_name, over) => {
    expect(toPublicTestimonial(review(over as Partial<TestimonialDoc>), 'en', {})).toBeNull()
  })

  it('stars outside 1–5 and links that are not Google review pages are dropped, the review stays', () => {
    const t = toPublicTestimonial(review({ stars: 7, sourceLink: 'https://evil.example/r' }), 'en', {})
    expect(t?.review).toEqual({ source: 'google', stars: null, reviewedOn: '2026-11-30T00:00:00.000Z', link: null })
  })

  it('a picture of a student\'s drawing shows the picture and its subject', () => {
    const t = toPublicTestimonial(work(), 'en', {})
    expect(t?.work).toEqual({ url: '/api/media/file/w.jpg', alt: 'A peacock' })
    expect(t?.subject).toBe('drawing')
    expect(t?.review).toBeNull()
  })

  it('a picture of a student\'s work needs a consent record like everything else', () => {
    expect(toPublicTestimonial(work({ consent: null }), 'en', {})).toBeNull()
  })

  it('a flip-card quote keeps its work picture', () => {
    const t = toPublicTestimonial(doc({ kind: 'quote', before: null, after: null, subject: 'handwriting', work: { url: '/api/media/file/q.jpg', alt: '' } }), 'en', {})
    expect(t?.work).toEqual({ url: '/api/media/file/q.jpg', alt: '' })
    expect(t?.subject).toBe('handwriting')
  })
})
