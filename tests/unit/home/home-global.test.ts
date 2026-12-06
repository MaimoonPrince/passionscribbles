import { describe, expect, it } from 'vitest'

import { homeRead, homeUpdate } from '@/access/home'
import { faqJsonLd, reviewBadge, validateReviewLink, validateSiteLink, validateStars } from '@/lib/home'

const req = (user: { id: number; role: 'owner' | 'editor' | 'fulfilment' } | null) => ({ req: { user } }) as never

describe('Home access', () => {
  it('owners and editors write the home page words; fulfilment and visitors cannot', () => {
    expect(homeUpdate(req({ id: 1, role: 'owner' }))).toBe(true)
    expect(homeUpdate(req({ id: 2, role: 'editor' }))).toBe(true)
    expect(homeUpdate(req({ id: 3, role: 'fulfilment' }))).toBe(false)
    expect(homeUpdate(req(null))).toBe(false)
  })

  it('the admin entry is staff-only; the home page reads it on the server', () => {
    expect(homeRead(req({ id: 3, role: 'fulfilment' }))).toBe(true)
    expect(homeRead(req(null))).toBe(false)
  })
})

describe('validateSiteLink (buttons on the home page stay on this site)', () => {
  it.each(['/workbooks', '/courses/phonics-launchpad', ''])('accepts %s', (v) => expect(validateSiteLink(v)).toBe(true))

  it.each(['https://evil.example', '//evil.example', 'javascript:alert(1)', 'workbooks'])('refuses %s', (v) =>
    expect(validateSiteLink(v)).toBe('A page on this site, starting with /, e.g. /workbooks'),
  )
})

describe('validateReviewLink (the review stars link only to Google reviews)', () => {
  it.each(['', 'https://g.page/r/abc123/review', 'https://maps.app.goo.gl/xyz', 'https://www.google.com/maps/place/Passion+Scribbles'])('accepts %s', (v) =>
    expect(validateReviewLink(v)).toBe(true),
  )

  it.each(['http://g.page/r/abc', 'https://www.google.com/search?q=x', 'https://evil.example/maps', 'javascript:alert(1)', 'g.page/r/abc'])('refuses %s', (v) =>
    expect(validateReviewLink(v)).toBe('A Google reviews link starting with https://, e.g. https://g.page/r/…'),
  )
})

describe('validateStars', () => {
  it.each([null, undefined, 1, 5])('accepts %s', (v) => expect(validateStars(v)).toBe(true))
  it.each([0, 6, 4.5])('refuses %s', (v) => expect(validateStars(v)).toBe('A whole number from 1 to 5'))
})

describe('reviewBadge (D-056: only from real numbers the owner typed in)', () => {
  it('shows when both the average and the count are set', () => {
    expect(reviewBadge({ average: 4.9, count: 120, link: 'https://g.page/r/abc' })).toEqual({ average: 4.9, count: 120, link: 'https://g.page/r/abc' })
    expect(reviewBadge({ average: 5, count: 1 })).toEqual({ average: 5, count: 1, link: null })
  })
  it.each([
    ['nothing', null],
    ['no count', { average: 4.8 }],
    ['no average', { count: 30 }],
    ['zero reviews', { average: 4.8, count: 0 }],
    ['an average above 5', { average: 5.2, count: 10 }],
    ['an average below 1', { average: 0.5, count: 10 }],
    ['a part review', { average: 4.8, count: 2.5 }],
  ])('hides with %s', (_, summary) => expect(reviewBadge(summary)).toBeNull())
  it('drops a link that is not a Google reviews page', () => {
    expect(reviewBadge({ average: 4.5, count: 9, link: 'https://example.com' })?.link).toBeNull()
  })
})

describe('faqJsonLd', () => {
  it('describes only the real questions as an FAQPage', () => {
    expect(JSON.parse(faqJsonLd([{ question: 'Is it online?', answer: 'Yes, live on Zoom.' }])!)).toEqual({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [{ '@type': 'Question', name: 'Is it online?', acceptedAnswer: { '@type': 'Answer', text: 'Yes, live on Zoom.' } }],
    })
  })
  it('gives nothing when there are no questions', () => expect(faqJsonLd([])).toBeNull())
  it('cannot close the script tag it sits in', () => {
    const out = faqJsonLd([{ question: '</script><script>alert(1)</script>', answer: 'a & b' }])!
    expect(out).not.toContain('<')
    expect(JSON.parse(out).mainEntity[0].name).toBe('</script><script>alert(1)</script>')
  })
})
