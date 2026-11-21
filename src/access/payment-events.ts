import type { Access } from 'payload'

import { hasRole } from '@/access/users'

// The webhook log is for the owner, to look into a payment question. Writes: server only (noOne).
export const paymentEventsRead: Access = ({ req: { user } }) => hasRole(user as Parameters<typeof hasRole>[0], 'owner')
