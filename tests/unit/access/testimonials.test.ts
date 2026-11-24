import type { Access, FieldAccess } from 'payload'
import { describe, expect, it, vi } from 'vitest'

import { Testimonials } from '@/collections/Testimonials'

type Role = 'owner' | 'editor' | 'fulfilment'
const req = (user: { id: number; role: Role } | null) => ({ req: { user } }) as never
const owner = { id: 1, role: 'owner' as const }
const editor = { id: 2, role: 'editor' as const }
const fulfilment = { id: 3, role: 'fulfilment' as const }

type AnyField = { name?: string; fields?: AnyField[]; access?: Record<string, FieldAccess> }
const allFields = (fields: AnyField[]): AnyField[] => fields.flatMap((f) => (f.name ? [f] : allFields(f.fields ?? [])))
const field = (name: string) => allFields(Testimonials.fields as AnyField[]).find((f) => f.name === name)!

// Testimonials (docs/02 sections 13 and 14; plan R7 step 4): editors draft them; only the owner links
// the consent record and publishes.
describe('testimonials access', () => {
  it('visitors see only published testimonials; staff see all', () => {
    expect((Testimonials.access?.read as Access)(req(null))).toEqual({ published: { equals: true } })
    for (const user of [owner, editor, fulfilment]) expect((Testimonials.access?.read as Access)(req(user))).toBe(true)
  })

  it('the owner and editors write testimonials; fulfilment staff and visitors cannot', () => {
    for (const op of ['create', 'update', 'delete'] as const) {
      expect((Testimonials.access?.[op] as Access)(req(owner))).toBe(true)
      expect((Testimonials.access?.[op] as Access)(req(editor))).toBe(true)
      expect((Testimonials.access?.[op] as Access)(req(fulfilment))).toBe(false)
      expect((Testimonials.access?.[op] as Access)(req(null))).toBe(false)
    }
  })

  it.each(['consent', 'published'])('only the owner sets %s', (name) => {
    const access = field(name).access!
    for (const op of ['create', 'update'] as const) {
      expect(access[op](req(owner))).toBe(true)
      for (const user of [editor, fulfilment, null]) expect(access[op](req(user))).toBe(false)
    }
  })

  it('the internal list name never reaches visitors', () => {
    const read = field('label').access!.read
    expect(read(req(null))).toBe(false)
    for (const user of [owner, editor, fulfilment]) expect(read(req(user))).toBe(true)
  })

  it('only the owner can see which consent record a testimonial uses', () => {
    const read = field('consent').access!.read
    expect(read(req(owner))).toBe(true)
    for (const user of [editor, fulfilment, null]) expect(read(req(user))).toBe(false)
  })
})

describe('the publish rule runs on every save', () => {
  const hook = Testimonials.hooks!.beforeChange![0] as (args: Record<string, unknown>) => Promise<unknown>
  const run = (data: Record<string, unknown>, consent: Record<string, unknown> | null, originalDoc: Record<string, unknown> = {}) =>
    hook({
      data,
      originalDoc,
      req: { payload: { findByID: vi.fn(async () => consent) } },
    })

  it('refuses to publish without consent, with the reason in plain words', async () => {
    await expect(run({ published: true, consent: null }, null)).rejects.toThrow('Link a consent record before publishing')
  })

  it('refuses a published testimonial edited to show more than the consent allows', async () => {
    await expect(run({ firstName: 'Aadhya' }, { mayShow: 'work', where: 'website' }, { published: true, consent: 5 })).rejects.toThrow('covers the work only')
  })

  it('lets a valid one through unchanged', async () => {
    const data = { published: true, consent: 5, firstName: '' }
    await expect(run(data, { mayShow: 'work', where: 'both' })).resolves.toBe(data)
  })

  it('a draft saves without consent', async () => {
    const data = { published: false, quote: 'Lovely' }
    await expect(run(data, null)).resolves.toBe(data)
  })
})
