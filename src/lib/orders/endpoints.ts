import type { Endpoint, PayloadRequest } from 'payload'

import type { Role } from '@/access/users'
import { runOrderAction, type OrderAction } from '@/lib/orders/actions'
import { resendMailer } from '@/lib/email'
import { applyOrderAction, findActionOrder } from '@/lib/orders/db'
import { dbNotifier } from '@/lib/orders/notify'

// POST /api/orders/:id/<action> for the admin buttons (R5 step 18). Payload puts the logged-in staff
// member on req.user; everything else is decided in runOrderAction.
const ACTIONS: OrderAction[] = ['mark-paid-upi', 'mark-shipped', 'mark-delivered', 'cancel']

// A browser always sends Origin on a POST; a different host means another site is trying it.
export function isSameOrigin(headers: Headers): boolean {
  const origin = headers.get('origin')
  if (!origin) return true
  try {
    return new URL(origin).host === headers.get('host')
  } catch {
    return false
  }
}

async function readBody(req: PayloadRequest): Promise<unknown> {
  try {
    return await req.json?.()
  } catch {
    return undefined
  }
}

export const orderEndpoints: Endpoint[] = ACTIONS.map((action) => ({
  path: `/:id/${action}`,
  method: 'post',
  handler: async (req) => {
    const res = await runOrderAction(action, String(req.routeParams?.id ?? ''), await readBody(req), {
      user: req.user ? { id: req.user.id, role: (req.user as { role?: Role | null }).role ?? null } : null,
      sameOrigin: isSameOrigin(req.headers),
      now: () => new Date(),
      findOrder: (id) => findActionOrder(req.payload, id),
      apply: applyOrderAction(req.payload),
      // A UPI payment the founder marked herself: the customer gets their invoice link (after the commit).
      onPaid: (orderId) => dbNotifier(req.payload, resendMailer(), process.env.SITE_URL ?? '').paid(orderId),
    })
    // Tell the customer their parcel is on its way (after the change is committed).
    if (action === 'mark-shipped' && res.status === 200) await dbNotifier(req.payload, resendMailer(), process.env.SITE_URL ?? '').shipped(String(req.routeParams?.id))
    return Response.json(res.body, { status: res.status, headers: { 'cache-control': 'no-store' } })
  },
}))
