import type { Access, CollectionBeforeChangeHook } from 'payload'
import { describe, expect, it } from 'vitest'

import { Media, onlyOwnerMakesOurs } from '@/collections/Media'

type Role = 'owner' | 'editor' | 'fulfilment'
const user = (role: Role) => ({ id: 1, role })
const req = (role: Role | null) => ({ req: { user: role && user(role) } }) as never

describe('uploading pictures', () => {
  it('the owner and editors add, change and delete pictures; fulfilment staff and visitors cannot', () => {
    for (const op of ['create', 'update', 'delete'] as const) {
      const access = Media.access?.[op] as Access
      expect(access(req('owner'))).toBe(true)
      expect(access(req('editor'))).toBe(true)
      expect(access(req('fulfilment'))).toBe(false)
      expect(access(req(null))).toBe(false)
    }
  })

  it('takes photos only: no SVG (it can carry scripts), PDF or video', () => {
    expect((Media.upload as { mimeTypes: string[] }).mimeTypes).toEqual(['image/jpeg', 'image/png', 'image/webp'])
  })

  it('makes staff say whose picture it is, with no ready-made answer', () => {
    const whose = Media.fields.find((f) => 'name' in f && f.name === 'whose')
    expect(whose).toMatchObject({ required: true })
    expect(whose).not.toHaveProperty('defaultValue')
  })
})

describe("a student's picture becoming ours", () => {
  const change = (role: Role, from: string, to: string) =>
    (onlyOwnerMakesOurs as CollectionBeforeChangeHook)({ operation: 'update', originalDoc: { whose: from }, data: { whose: to }, req: { user: user(role) } } as never)

  it('is refused for an editor and allowed for the owner', () => {
    expect(() => change('editor', 'student', 'ours')).toThrow('Only the owner')
    expect(change('owner', 'student', 'ours')).toEqual({ whose: 'ours' })
  })

  it('an editor may make one of ours private', () => {
    expect(change('editor', 'ours', 'student')).toEqual({ whose: 'student' })
  })
})
