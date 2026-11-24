import type { Access } from 'payload'
import { describe, expect, it, vi } from 'vitest'

import { ConsentRecords, recheckTestimonials, unpublishBeforeDelete } from '@/collections/ConsentRecords'

type Role = 'owner' | 'editor' | 'fulfilment'
const req = (user: { id: number; role: Role } | null) => ({ req: { user } }) as never
const owner = { id: 1, role: 'owner' as const }
const others = [null, { id: 2, role: 'editor' as const }, { id: 3, role: 'fulfilment' as const }]

// Consent records hold parents' and children's names and contacts (docs/02 sections 13 and 14; AGENTS.md
// red zone). Only the owner reads or changes them, through admin, the REST API or GraphQL alike.
describe('consent records access', () => {
  it('the owner can read, create, update and delete them', () => {
    for (const op of ['read', 'create', 'update', 'delete'] as const) expect((ConsentRecords.access?.[op] as Access)(req(owner))).toBe(true)
  })

  it.each(others)('nobody else can do anything with them (%o)', (user) => {
    for (const op of ['read', 'create', 'update', 'delete'] as const) expect((ConsentRecords.access?.[op] as Access)(req(user))).toBe(false)
  })

  it('the collection is hidden in admin from everyone but the owner', () => {
    const hidden = ConsentRecords.admin?.hidden as (args: { user: unknown }) => boolean
    expect(hidden({ user: owner })).toBe(false)
    for (const user of others) expect(hidden({ user })).toBe(true)
  })

  it('records what may be shown, where, when and how it was given, and when it was withdrawn', () => {
    const names = JSON.stringify(ConsentRecords.fields)
    for (const name of ['parentOrAdultName', 'subjectChildFirstName', 'mayShow', 'where', 'givenOn', 'howGiven', 'evidenceNote', 'withdrawnOn']) {
      expect(names).toContain(`"name":"${name}"`)
    }
  })
})

// Withdrawing or narrowing a consent takes its testimonials off the site in the same save.
describe('consent changes reach the testimonials', () => {
  const published = [
    { id: 11, published: true, firstName: 'Aadhya', showsFace: false },
    { id: 12, published: true, firstName: '', showsFace: false },
  ]
  const fakeReq = () => {
    const update = vi.fn(async (_args: unknown) => ({}))
    const find = vi.fn(async (_args: unknown) => ({ docs: published }))
    return { req: { payload: { find, update } }, update, find }
  }
  const updated = (update: ReturnType<typeof vi.fn>) => update.mock.calls.map((c) => (c[0] as { id: number }).id)

  it('withdrawn: every linked testimonial is unpublished', async () => {
    const { req, update } = fakeReq()
    await recheckTestimonials({ doc: { id: 5, mayShow: 'face', where: 'website', withdrawnOn: '2026-11-24' }, req, operation: 'update' } as never)
    expect(updated(update)).toEqual([11, 12])
    expect(update.mock.calls[0][0]).toMatchObject({ collection: 'testimonials', data: { published: false } })
  })

  it('narrowed to the work only: only the one showing a name comes off', async () => {
    const { req, update } = fakeReq()
    await recheckTestimonials({ doc: { id: 5, mayShow: 'work', where: 'website', withdrawnOn: null }, req, operation: 'update' } as never)
    expect(updated(update)).toEqual([11])
  })

  it('still valid: nothing changes', async () => {
    const { req, update } = fakeReq()
    await recheckTestimonials({ doc: { id: 5, mayShow: 'work-first-name', where: 'both', withdrawnOn: null }, req, operation: 'update' } as never)
    expect(update).not.toHaveBeenCalled()
  })

  it('deleted: every linked testimonial is unpublished first', async () => {
    const { req, update, find } = fakeReq()
    await unpublishBeforeDelete({ id: 5, req } as never)
    expect(find.mock.calls[0][0]).toMatchObject({ where: { and: [{ consent: { equals: 5 } }, { published: { equals: true } }] } })
    expect(updated(update)).toEqual([11, 12])
  })
})
