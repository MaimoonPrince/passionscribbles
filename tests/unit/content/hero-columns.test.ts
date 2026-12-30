import { describe, expect, it } from 'vitest'

import { heroColumn, toColumnItem, type HeroItemDoc } from '@/lib/content/hero-columns'

// What the hero columns may show (D-055, D-057): Maimoon's own pictures always; a student's only with
// a website consent record that has not been withdrawn. Nothing about the consent reaches the page.
const consent = { mayShow: 'work' as const, where: 'website' as const, withdrawnOn: null, parentOrAdultName: 'Priya Raman', contact: '919876543210' }
const item = (over: Partial<HeroItemDoc> = {}): HeroItemDoc => ({
  id: 'a1',
  image: { url: '/api/media/file/h.jpg', alt: 'media alt' },
  label: 'after',
  owner: 'student',
  consent,
  alt: 'Neat cursive, Grade 3',
  ...over,
})

describe('toColumnItem', () => {
  it("shows a student's picture with a website consent, and nothing about the consent", () => {
    const shown = toColumnItem(item())
    expect(shown).toEqual({ id: 'a1', url: '/api/media/file/h.jpg', alt: 'Neat cursive, Grade 3', label: 'after', byMaimoon: false })
    expect(JSON.stringify(shown)).not.toMatch(/Priya|9876543210|mayShow/)
  })

  it("shows Maimoon's own picture without any consent record", () => {
    expect(toColumnItem(item({ owner: 'own', consent: null }))).toMatchObject({ byMaimoon: true })
  })

  it("does not show a picture marked a student's as Maimoon's own", () => {
    expect(toColumnItem(item({ owner: 'own', consent: null, image: { url: '/x', alt: '', whose: 'student' } }))).toBeNull()
  })

  it.each([
    ['no consent record', { consent: null }],
    ['an unpopulated consent id', { consent: 12 }],
    ['a withdrawn consent', { consent: { ...consent, withdrawnOn: '2026-12-01' } }],
    ['a consent for social media only', { consent: { ...consent, where: 'social' as const } }],
    ['no image', { image: null }],
  ])("hides a student's picture with %s", (_name, over) => {
    expect(toColumnItem(item(over as Partial<HeroItemDoc>))).toBeNull()
  })

  it('falls back to the picture\'s own description, or none', () => {
    expect(toColumnItem(item({ alt: null }))?.alt).toBe('media alt')
    expect(toColumnItem(item({ alt: null, image: { url: '/x.jpg', alt: null } }))?.alt).toBe('')
  })
})

describe('heroColumn', () => {
  it("stays empty (Maimoon's own art shows, own-art.ts) until at least four pictures may be shown", () => {
    const three = [item({ id: '1' }), item({ id: '2' }), item({ id: '3' }), item({ id: '4', consent: null })]
    expect(heroColumn(three)).toEqual([])
    expect(heroColumn([...three, item({ id: '5', owner: 'own' })])).toHaveLength(4)
    expect(heroColumn(null)).toEqual([])
  })
})
