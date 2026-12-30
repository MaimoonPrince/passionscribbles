// @vitest-environment node
import config from '@/payload.config'
import { getPayload, type Payload } from 'payload'
import sharp from 'sharp'
import { beforeAll, describe, expect, it } from 'vitest'

// Pictures and consent in Postgres (R11 step 6). CI only, on the throwaway database.
let payload: Payload
let n = 0

const photo = async () => {
  const data = await sharp({ create: { width: 2000, height: 1000, channels: 3, background: '#e87' } })
    .withExif({ IFD0: { Copyright: 'Int Test Phone' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '13/1 5/1 0/1' } })
    .jpeg()
    .toBuffer()
  return { data, mimetype: 'image/jpeg', name: `int-test-${Date.now()}-${++n}.jpg`, size: data.length }
}
const picture = async (whose: 'ours' | 'student') => payload.create({ collection: 'media', data: { alt: 'int test', whose }, file: await photo(), overrideAccess: true })
const newConsent = (over: Record<string, unknown> = {}) =>
  payload.create({
    collection: 'consent-records',
    data: { parentOrAdultName: 'Int Test Parent', mayShow: 'work', where: 'website', givenOn: new Date().toISOString(), howGiven: 'whatsapp', ...over },
    overrideAccess: true,
  })
const visitorSees = async (id: number) => (await payload.find({ collection: 'media', where: { id: { equals: id } }, overrideAccess: false })).totalDocs === 1

describe('pictures in Postgres', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })

  it('shrinks an upload to WebP and removes the hidden data (location, device)', async () => {
    const p = await picture('ours')
    expect(p).toMatchObject({ mimeType: 'image/webp', width: 1600, height: 800, sizes: { card: { width: 800, mimeType: 'image/webp' } } })
    for (const name of [p.filename!, p.sizes!.card!.filename!]) expect((await sharp(`media/${name}`).metadata()).exif).toBeUndefined()
  })

  it('refuses a file that is not a photo', async () => {
    const data = Buffer.from('%PDF-1.4\n%%EOF')
    await expect(payload.create({ collection: 'media', data: { alt: 'x', whose: 'ours' }, file: { data, mimetype: 'application/pdf', name: 'a.pdf', size: data.length }, overrideAccess: true })).rejects.toThrow()
  })

  it('visitors see ours, and never an unused student picture', async () => {
    expect(await visitorSees((await picture('ours')).id)).toBe(true)
    expect(await visitorSees((await picture('student')).id)).toBe(false)
  })

  it('a consent opens the picture, and withdrawing it closes the picture again', async () => {
    const [p, consent] = [await picture('student'), await newConsent()]
    await payload.create({ collection: 'testimonials', data: { label: 'int test', kind: 'work', work: p.id, published: true, consent: consent.id }, overrideAccess: true })
    expect(await visitorSees(p.id)).toBe(true)
    await payload.update({ collection: 'consent-records', id: consent.id, data: { withdrawnOn: new Date().toISOString() }, overrideAccess: true })
    expect(await visitorSees(p.id)).toBe(false)
  })

  it('a draft keeps its picture closed, even one wrongly marked ours', async () => {
    const p = await picture('ours')
    await payload.create({ collection: 'testimonials', data: { label: 'int test', kind: 'work', work: p.id }, overrideAccess: true })
    expect(await visitorSees(p.id)).toBe(false)
  })
})
