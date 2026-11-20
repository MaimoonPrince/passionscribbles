import type { Access } from 'payload'

import { hasRole } from '@/access/users'

type Staff = Parameters<typeof hasRole>[0]

// The admin entry is staff-only; the home page reads it on the server (src/lib/get-home.ts).
export const homeRead: Access = ({ req: { user } }) => hasRole(user as Staff, 'owner', 'editor', 'fulfilment')
export const homeUpdate: Access = ({ req: { user } }) => hasRole(user as Staff, 'owner', 'editor')
