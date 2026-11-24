import type { Access } from 'payload'
import { describe, expect, it } from 'vitest'

import { ConsentRecords } from '@/collections/ConsentRecords'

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
