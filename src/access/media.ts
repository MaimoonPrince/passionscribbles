import type { Access, Where } from 'payload'

import { productsWrite } from '@/access/products'
import { hasRole } from '@/access/users'
import { columnPictureProblem, consentOf, publishProblem } from '@/lib/content/consent'

type Staff = Parameters<typeof hasRole>[0]
type Id = number | string
type Used = { published?: boolean | null; firstName?: string | null; showsFace?: boolean | null; consent?: unknown; before?: unknown; after?: unknown; work?: unknown }
type ColumnItem = { owner: 'own' | 'student'; consent?: unknown; image?: unknown }

const idOf = (v: unknown) => (v && typeof v === 'object' && 'id' in v ? v.id : v) as Id | null | undefined

// Every picture used as a student's or client's, and those a valid, published consent opens. The
// consent rule itself lives in src/lib/content/consent.ts, shared with the pages.
export function studentPictures(testimonials: Used[], columnItems: ColumnItem[]): { used: Id[]; open: Id[] } {
  const used = new Set<Id>()
  const open = new Set<Id>()
  const add = (pictures: unknown[], allowed: boolean) => {
    for (const id of pictures.map(idOf)) {
      if (id == null) continue
      used.add(id)
      if (allowed) open.add(id)
    }
  }
  for (const t of testimonials) add([t.before, t.after, t.work], Boolean(t.published) && !publishProblem(t, consentOf(t.consent)))
  for (const i of columnItems) if (i.owner !== 'own') add([i.image], !columnPictureProblem(i))
  return { used: [...used], open: [...open] }
}

// Who can open a picture (R11 step 6). Payload applies this to the file's own address, the REST API
// and GraphQL alike. Staff see all. Visitors see ours, and a student's or client's only while a
// consent opens it; worked out on every read, so a withdrawal closes it at once. If the lookup fails,
// the read fails too: closed, never open.
export const mediaRead: Access = async ({ req }) => {
  if (hasRole(req.user as Staff, 'owner', 'editor', 'fulfilment')) return true
  const [testimonials, home] = await Promise.all([
    req.payload.find({
      collection: 'testimonials',
      depth: 1,
      pagination: false,
      overrideAccess: true,
      req,
      select: { published: true, firstName: true, showsFace: true, consent: true, before: true, after: true, work: true },
    }),
    req.payload.findGlobal({ slug: 'home', depth: 1, overrideAccess: true, req, select: { heroHandwriting: true, heroDrawings: true } }),
  ])
  const { used, open } = studentPictures(testimonials.docs, [...(home.heroHandwriting ?? []), ...(home.heroDrawings ?? [])])
  // A picture marked "ours" by mistake but used as a student's still needs the consent.
  const ours: Where = used.length ? { and: [{ whose: { equals: 'ours' } }, { id: { not_in: used } }] } : { whose: { equals: 'ours' } }
  return open.length ? { or: [ours, { id: { in: open } }] } : ours
}

export const mediaWrite = productsWrite
