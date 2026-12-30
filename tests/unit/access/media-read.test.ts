import type { Access } from 'payload'
import { describe, expect, it, vi } from 'vitest'

import { studentPictures } from '@/access/media'
import { Media } from '@/collections/Media'

// Who can open a picture by its address (R11 step 6). A student's or client's picture is closed to
// visitors unless something published uses it with a consent record that covers it.
const consent = { mayShow: 'work', where: 'website', withdrawnOn: null }
const story = (over: Record<string, unknown> = {}) => ({ published: true, firstName: null, showsFace: false, consent, before: null, after: null, work: 7, ...over })
const item = (over: Record<string, unknown> = {}) => ({ owner: 'student' as const, consent, image: 7, ...over })

const CLOSED: [string, Record<string, unknown>][] = [
  ['no consent record', { consent: null }],
  ['a consent that is only an id (not read)', { consent: 12 }],
  ['a consent for social media only', { consent: { ...consent, where: 'social' } }],
  ['a withdrawn consent', { consent: { ...consent, withdrawnOn: '2026-12-01' } }],
]

describe('studentPictures', () => {
  const CLOSED_STORY: typeof CLOSED = [
    ...CLOSED,
    ['a face the consent does not cover', { showsFace: true }],
    ['a name the consent does not cover', { firstName: 'Aadhya' }],
    ['a testimonial that is not published', { published: false }],
  ]
  it.each(CLOSED_STORY)("keeps a testimonial's picture closed with %s", (_name, over) => {
    expect(studentPictures([story(over)], [])).toEqual({ used: [7], open: [] })
  })

  it.each(CLOSED)('keeps a column picture closed with %s', (_name, over) => {
    expect(studentPictures([], [item(over)])).toEqual({ used: [7], open: [] })
  })

  it('opens a picture that a published testimonial or a column uses with a valid consent', () => {
    expect(studentPictures([story()], [])).toEqual({ used: [7], open: [7] })
    expect(studentPictures([], [item()])).toEqual({ used: [7], open: [7] })
  })

  it('covers before, after and work pictures, read as ids or as whole records', () => {
    expect(studentPictures([story({ before: 1, after: { id: 2, url: '/x' }, work: null })], []).open).toEqual([1, 2])
  })

  it("leaves Maimoon's own column pictures alone", () => {
    expect(studentPictures([], [item({ owner: 'own', consent: null })])).toEqual({ used: [], open: [] })
  })
})

describe('reading pictures', () => {
  const read = Media.access?.read as Access
  const visitor = (testimonials: unknown[], heroHandwriting: unknown[] = []) => {
    const payload = { find: vi.fn(async () => ({ docs: testimonials })), findGlobal: vi.fn(async () => ({ heroHandwriting, heroDrawings: null })) }
    return { payload, result: () => read({ req: { user: null, payload } } as never) }
  }

  it('any staff member sees every picture', async () => {
    for (const role of ['owner', 'editor', 'fulfilment']) expect(await read({ req: { user: { id: 1, role } } } as never)).toBe(true)
  })

  it('visitors see only ours while no student picture is in use', async () => {
    expect(await visitor([]).result()).toEqual({ whose: { equals: 'ours' } })
  })

  it('a picture wrongly marked ours but used as a student’s stays closed', async () => {
    expect(await visitor([story({ consent: null })]).result()).toEqual({ and: [{ whose: { equals: 'ours' } }, { id: { not_in: [7] } }] })
  })

  it('a consented picture opens, beside ours', async () => {
    expect(await visitor([], [item()]).result()).toEqual({ or: [{ and: [{ whose: { equals: 'ours' } }, { id: { not_in: [7] } }] }, { id: { in: [7] } }] })
  })

  it('checks every testimonial, not just the first page', async () => {
    const { payload, result } = visitor([])
    await result()
    expect(payload.find).toHaveBeenCalledWith(expect.objectContaining({ pagination: false, overrideAccess: true }))
  })

  it('stays closed when the consent cannot be looked up', async () => {
    const payload = { find: async () => Promise.reject(new Error('database down')), findGlobal: async () => ({}) }
    await expect(read({ req: { user: null, payload } } as never)).rejects.toThrow('database down')
  })

  it('browsers may keep a picture for an hour, shared caches never', () => {
    const headers = new Headers()
    ;(Media.upload as { modifyResponseHeaders: (a: { headers: Headers }) => void }).modifyResponseHeaders({ headers })
    expect(headers.get('Cache-Control')).toBe('private, max-age=3600')
  })
})
