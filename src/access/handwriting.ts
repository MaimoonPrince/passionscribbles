import type { Access } from 'payload'

import { hasRole } from '@/access/users'

type Staff = Parameters<typeof hasRole>[0]

// The admin entry is staff-only. Visitors get just the strokes through GET /api/handwriting.
export const handwritingRead: Access = ({ req: { user } }) => hasRole(user as Staff, 'owner', 'editor', 'fulfilment')

// docs/05 section 4.1: Owner and Editor may write.
export const handwritingUpdate: Access = ({ req: { user } }) => hasRole(user as Staff, 'owner', 'editor')
