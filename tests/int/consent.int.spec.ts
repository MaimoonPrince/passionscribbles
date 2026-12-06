import config from '@/payload.config'
import { getPayload, type Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { getPublicTestimonials } from '@/lib/content/testimonials'

// "A testimonial without a consent record can't be published" (docs/05 R7 "Done when"; plan R7
// step 5), in Postgres. CI only, on the throwaway database.
let payload: Payload

const newConsent = (over: Record<string, unknown> = {}) =>
  payload.create({
    collection: 'consent-records',
    data: { parentOrAdultName: 'Int Test Parent', mayShow: 'work-first-name', where: 'website', givenOn: new Date().toISOString(), howGiven: 'whatsapp', ...over },
    overrideAccess: true,
  })

const newTestimonial = (data: Record<string, unknown>) =>
  payload.create({ collection: 'testimonials', data: { label: 'int test', kind: 'quote', quote: 'Int test words', ...data }, overrideAccess: true })

describe('testimonials and consent in Postgres', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })

  it('refuses to publish a testimonial with no consent record', async () => {
    await expect(newTestimonial({ published: true })).rejects.toThrow('Link a consent record')
  })

  it('refuses to publish a name the consent does not cover', async () => {
    const consent = await newConsent({ mayShow: 'work' })
    await expect(newTestimonial({ published: true, consent: consent.id, firstName: 'Aadhya' })).rejects.toThrow('covers the work only')
  })

  it('withdrawing the consent unpublishes the testimonial in the same save, and the website stops showing it', async () => {
    const consent = await newConsent()
    const t = await newTestimonial({ published: true, consent: consent.id, firstName: 'Aadhya', quote: 'Withdraw me' })
    expect((await getPublicTestimonials('en')).some((p) => p.id === t.id)).toBe(true)

    await payload.update({ collection: 'consent-records', id: consent.id, data: { withdrawnOn: new Date().toISOString() }, overrideAccess: true })
    expect((await payload.findByID({ collection: 'testimonials', id: t.id, overrideAccess: true })).published).toBe(false)
    expect((await getPublicTestimonials('en')).some((p) => p.id === t.id)).toBe(false)
  })

  it('deleting the consent record unpublishes its testimonials first', async () => {
    const consent = await newConsent()
    const t = await newTestimonial({ published: true, consent: consent.id })
    await payload.delete({ collection: 'consent-records', id: consent.id, overrideAccess: true })
    expect((await payload.findByID({ collection: 'testimonials', id: t.id, overrideAccess: true })).published).toBe(false)
  })

  it('visitors reading through the API never see the consent link or the internal label', async () => {
    const consent = await newConsent()
    const t = await newTestimonial({ published: true, consent: consent.id, label: 'Aadhya Raman Grade 4' })
    const seen = await payload.findByID({ collection: 'testimonials', id: t.id, overrideAccess: false, depth: 1 })
    expect(JSON.stringify(seen)).not.toMatch(/Int Test Parent|Aadhya Raman/)
    expect(seen.consent).toBeUndefined()
  })

  // D-056: reviews and pictures of students' work follow the same rule as every testimonial.
  it('refuses to publish a review or a picture of work with no consent record', async () => {
    await expect(newTestimonial({ kind: 'review', source: 'google', stars: 5, published: true })).rejects.toThrow('Link a consent record')
    await expect(newTestimonial({ kind: 'work', subject: 'drawing', quote: null, published: true })).rejects.toThrow('Link a consent record')
  })

  it('a published review shows on the website with its stars, and leaves when the consent is withdrawn', async () => {
    const consent = await newConsent()
    const r = await newTestimonial({ kind: 'review', quote: 'Int review words', source: 'whatsapp', stars: 4, published: true, consent: consent.id })
    const shown = (await getPublicTestimonials('en')).find((p) => p.id === r.id)
    expect(shown?.review).toMatchObject({ source: 'whatsapp', stars: 4 })

    await payload.update({ collection: 'consent-records', id: consent.id, data: { withdrawnOn: new Date().toISOString() }, overrideAccess: true })
    expect((await getPublicTestimonials('en')).some((p) => p.id === r.id)).toBe(false)
  })
})

