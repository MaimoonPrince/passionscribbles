import type { Access } from 'payload'

import { hasRole } from '@/access/users'

type Staff = Parameters<typeof hasRole>[0]

// Business details (seller name, FROM address, label phone) are for staff only. The website reads
// the few public fields on the server through getPublicSettings(); see src/lib/settings.ts.
export const settingsRead: Access = ({ req: { user } }) => hasRole(user as Staff, 'owner', 'editor', 'fulfilment')

export const settingsUpdate: Access = ({ req: { user } }) => hasRole(user as Staff, 'owner')
