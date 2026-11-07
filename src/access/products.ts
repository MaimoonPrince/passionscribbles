import type { Access } from 'payload'

import { hasRole } from '@/access/users'

// The shop is public. Drafts and hidden products arrive in phase 2.
export const productsRead: Access = () => true

export const productsWrite: Access = ({ req: { user } }) =>
  hasRole(user as Parameters<typeof hasRole>[0], 'owner', 'editor')
