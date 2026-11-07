import type { Access, CollectionBeforeChangeHook, FieldAccess } from 'payload'

// Staff roles. Who can do what is set out in docs/02-master-prompt.md, section 13.
export const ROLES = ['owner', 'editor', 'fulfilment'] as const
export type Role = (typeof ROLES)[number]

type MaybeStaff = { id: number | string; role?: Role | null } | null | undefined

export const hasRole = (user: MaybeStaff, ...roles: Role[]): boolean =>
  Boolean(user?.role && roles.includes(user.role))

// Only an owner creates staff accounts. (The very first account is created by
// Payload's "create first user" screen, which skips access checks; see firstUserIsOwner.)
export const usersCreate: Access = ({ req: { user } }) => hasRole(user as MaybeStaff, 'owner')

// Owners see and edit everyone; other staff only their own account.
export const usersReadOrUpdate: Access = ({ req: { user } }) => {
  if (hasRole(user as MaybeStaff, 'owner')) return true
  return user ? { id: { equals: user.id } } : false
}

// Owners can delete other accounts, never their own (so there is always an owner).
export const usersDelete: Access = ({ req: { user } }) =>
  hasRole(user as MaybeStaff, 'owner') && user ? { id: { not_equals: user.id } } : false

// Only an owner changes roles, and never their own.
export const canChangeRole: FieldAccess = ({ req: { user }, id }) =>
  hasRole(user as MaybeStaff, 'owner') && user?.id !== id

// The first account ever created becomes the owner, whatever the form said.
export const firstUserIsOwner: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  if (operation !== 'create') return data
  const { totalDocs } = await req.payload.count({ collection: 'users', overrideAccess: true })
  return totalDocs === 0 ? { ...data, role: 'owner' } : data
}
