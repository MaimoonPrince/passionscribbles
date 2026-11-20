import type { Access } from 'payload'

import { hasRole } from '@/access/users'

type Staff = Parameters<typeof hasRole>[0]

// Visitors see only what is published; any staff member sees everything (to prepare and check it).
// Shared by workbooks, courses and batches.
export const publishedOrStaff: Access = ({ req: { user } }) =>
  hasRole(user as Staff, 'owner', 'editor', 'fulfilment') ? true : { published: { equals: true } }

export const productsRead = publishedOrStaff

export const productsWrite: Access = ({ req: { user } }) => hasRole(user as Staff, 'owner', 'editor')
