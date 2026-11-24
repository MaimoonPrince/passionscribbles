import type { Endpoint, PayloadRequest } from 'payload'

import type { Role } from '@/access/users'
import { runInvoiceLink } from '@/lib/invoice/send'
import type { Locale } from '@/lib/i18n'
import { runOrderAction, type OrderAction } from '@/lib/orders/actions'
import { resendMailer } from '@/lib/email'
import { applyOrderAction, findActionOrder, rotateInvoiceToken } from '@/lib/orders/db'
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

// The public address for links sent to customers: SITE_URL, else the address this request came to.
const siteUrl = (req: PayloadRequest): string => process.env.SITE_URL?.replace(/\/$/, '') || (req.url ? new URL(req.url).origin : '')

const staffUser = (req: PayloadRequest) => (req.user ? { id: req.user.id, role: (req.user as { role?: Role | null }).role ?? null } : null)

// POST /api/orders/:id/invoice-link: "Send invoice on WhatsApp" (src/lib/invoice/send.ts).
const invoiceLink: Endpoint = {
  path: '/:id/invoice-link',
  method: 'post',
  handler: async (req) => {
    const res = await runInvoiceLink(String(req.routeParams?.id ?? ''), {
      // Only staff accounts: req.user from another auth collection (customers, phase 6b) never counts.
      user: req.user?.collection === 'users' ? staffUser(req) : null,
      sameOrigin: isSameOrigin(req.headers),
      findOrder: async (id) => {
        const o = await req.payload.findByID({ collection: 'orders', id: Number(id), depth: 0, overrideAccess: true, disableErrors: true })
        return o ? { id: o.id, code: o.code, phone: o.phone, language: (o.language ?? 'en') as Locale, invoiceNumber: o.invoiceNumber ?? null } : null
      },
      rotate: (id) => rotateInvoiceToken(req.payload, id),
      siteUrl: siteUrl(req),
    })
    return Response.json(res.body, { status: res.status, headers: { 'cache-control': 'no-store' } })
  },
}

export const orderEndpoints: Endpoint[] = [...ACTIONS.map((action): Endpoint => ({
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
})), invoiceLink]
