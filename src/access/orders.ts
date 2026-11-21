import type { Access } from 'payload'

import { hasRole } from '@/access/users'

type Staff = Parameters<typeof hasRole>[0]

// Orders hold parents' names, phones, emails and addresses. Only the owner and fulfilment staff
// see them; editors work on content and never need customer data (docs/02 section 13).
export const ordersRead: Access = ({ req: { user } }) => hasRole(user as Staff, 'owner', 'fulfilment')

// Nobody writes orders or payment records through the REST API, GraphQL or the admin form.
// Server code does, through src/lib/orders, with overrideAccess (AGENTS.md: status changes only
// in the one state-machine module). Also used as field access on status, amounts and the token hash.
export const noOne = (): boolean => false
