import { describe, expect, it, vi } from 'vitest'

import {
  canChangeRole,
  firstUserIsOwner,
  usersCreate,
  usersDelete,
  usersReadOrUpdate,
} from '@/access/users'

type FakeUser = { id: number; role: 'owner' | 'editor' | 'fulfilment' }

// Access functions only read `req.user`, so a minimal fake request is enough.
const req = (user: FakeUser | null) => ({ req: { user } }) as never

const owner: FakeUser = { id: 1, role: 'owner' }
const editor: FakeUser = { id: 2, role: 'editor' }
const fulfilment: FakeUser = { id: 3, role: 'fulfilment' }

describe('staff users: who can create accounts', () => {
  it('only an owner can create staff accounts', () => {
    expect(usersCreate(req(owner))).toBe(true)
    expect(usersCreate(req(editor))).toBe(false)
    expect(usersCreate(req(fulfilment))).toBe(false)
    expect(usersCreate(req(null))).toBe(false)
  })
})

describe('staff users: reading and editing accounts', () => {
  it('an owner can read and edit every account', () => {
    expect(usersReadOrUpdate(req(owner))).toBe(true)
  })

  it('editors and fulfilment staff can only reach their own account', () => {
    expect(usersReadOrUpdate(req(editor))).toEqual({ id: { equals: 2 } })
    expect(usersReadOrUpdate(req(fulfilment))).toEqual({ id: { equals: 3 } })
  })

  it('a visitor who is not logged in gets nothing', () => {
    expect(usersReadOrUpdate(req(null))).toBe(false)
  })
})

describe('staff users: deleting accounts', () => {
  it('an owner can delete other accounts but not their own', () => {
    expect(usersDelete(req(owner))).toEqual({ id: { not_equals: 1 } })
  })

  it('nobody else can delete accounts', () => {
    expect(usersDelete(req(editor))).toBe(false)
    expect(usersDelete(req(fulfilment))).toBe(false)
    expect(usersDelete(req(null))).toBe(false)
  })
})

describe('staff users: changing a role', () => {
  const field = (user: FakeUser | null, id?: number) => ({ req: { user }, id }) as never

  it("an owner can change someone else's role", () => {
    expect(canChangeRole(field(owner, 2))).toBe(true)
  })

  it('an owner cannot change their own role (no accidental lock-out)', () => {
    expect(canChangeRole(field(owner, 1))).toBe(false)
  })

  it('editors and fulfilment staff cannot change any role, including their own', () => {
    expect(canChangeRole(field(editor, 2))).toBe(false)
    expect(canChangeRole(field(editor, 3))).toBe(false)
    expect(canChangeRole(field(fulfilment, 3))).toBe(false)
    expect(canChangeRole(field(null, 2))).toBe(false)
  })
})

describe('staff users: the very first account', () => {
  const hookArgs = (existingUsers: number, role: string, operation: 'create' | 'update' = 'create') => ({
    data: { email: 'a@example.com', role },
    operation,
    req: { payload: { count: vi.fn().mockResolvedValue({ totalDocs: existingUsers }) } },
  })

  it('becomes owner even if the form asked for another role', async () => {
    const args = hookArgs(0, 'editor')
    const data = await firstUserIsOwner(args as never)
    expect(data.role).toBe('owner')
    expect(args.req.payload.count).toHaveBeenCalledWith({ collection: 'users', overrideAccess: true })
  })

  it('leaves later accounts alone', async () => {
    const data = await firstUserIsOwner(hookArgs(4, 'editor') as never)
    expect(data.role).toBe('editor')
  })

  it('does nothing on updates', async () => {
    const args = hookArgs(0, 'editor', 'update')
    const data = await firstUserIsOwner(args as never)
    expect(data.role).toBe('editor')
    expect(args.req.payload.count).not.toHaveBeenCalled()
  })
})
