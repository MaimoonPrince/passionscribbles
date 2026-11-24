import type { Payload } from 'payload'

import type { Mailer } from '@/lib/email'
import { customerInvoice, customerOrderSaved, customerShipped, founderNewOrder, founderPaid, type EmailOrder } from '@/lib/orders/emails'
import { rotateInvoiceToken } from '@/lib/orders/db'

// Who is told what, and when (plan R5 step 19). Called only after the order change is committed,
// so a replayed webhook or a rolled-back payment never sends anything. A failed email is logged by
// order code and never breaks the order.

export type NotifyDeps = {
  loadOrder: (id: number | string) => Promise<EmailOrder | null>
  alertEmail: () => Promise<string | null> // Settings → Email for new-order alerts
  mailer: Mailer
  siteUrl: string
  // A fresh private invoice link for the order (only its hash is stored); returns the token.
  issueInvoiceLink: (id: number | string) => Promise<string>
  log: (message: string) => void
}

export function orderNotifier(d: NotifyDeps) {
  const send = async (email: Parameters<Mailer>[0], code: string) => {
    try {
      await d.mailer(email)
    } catch {
      d.log(`[email] failed for ${code}`)
    }
  }
  return {
    // The token is known only now: the order keeps just its hash, so this is the one chance to send the link.
    async newOrder(id: number | string, token: string) {
      const o = await d.loadOrder(id)
      if (!o) return
      const to = await d.alertEmail()
      if (to) await send(founderNewOrder(o, to, d.siteUrl), o.code)
      await send(customerOrderSaved(o, `${d.siteUrl}/${o.language}/order/${token}`), o.code)
    },
    // Paid: the founder hears about online payments (she marked UPI ones herself); the customer gets
    // their invoice link either way.
    async paid(id: number | string) {
      const o = await d.loadOrder(id)
      if (!o) return
      if (o.paymentChoice === 'online') {
        const to = await d.alertEmail()
        if (to) await send(founderPaid(o, to, d.siteUrl), o.code)
      }
      if (!o.invoiceNumber) return
      let token: string
      try {
        token = await d.issueInvoiceLink(o.id)
      } catch {
        return d.log(`[email] invoice link failed for ${o.code}`)
      }
      await send(customerInvoice(o, `${d.siteUrl}/${o.language}/order/${token}/invoice`), o.code)
    },
    async shipped(id: number | string) {
      const o = await d.loadOrder(id)
      if (o) await send(customerShipped(o), o.code)
    },
  }
}

export function dbNotifier(payload: Payload, mailer: Mailer, siteUrl: string) {
  return orderNotifier({
    mailer,
    siteUrl,
    issueInvoiceLink: (id) => rotateInvoiceToken(payload, id),
    log: (message) => console.warn(message),
    alertEmail: async () => (await payload.findGlobal({ slug: 'settings', overrideAccess: true, depth: 0 })).orderAlertEmail || null,
    loadOrder: async (id) => {
      const o = await payload.findByID({ collection: 'orders', id, depth: 0, overrideAccess: true, disableErrors: true })
      if (!o) return null
      return {
        id: o.id,
        code: o.code,
        paymentChoice: o.paymentChoice,
        language: o.language ?? 'en',
        items: (o.items ?? []).map((i) => ({ title: i.title ?? '', format: i.format ?? 'hardcopy', style: i.style ?? null, quantity: i.quantity ?? 1 })),
        totalPaise: o.totalPaise ?? 0,
        email: o.email,
        courier: o.courier,
        trackingNumber: o.trackingNumber,
        invoiceNumber: o.invoiceNumber,
      }
    },
  })
}

// SITE_URL when set (emails need the public address); otherwise the address this request came to.
export const siteUrlFor = (request: Request): string => process.env.SITE_URL?.replace(/\/$/, '') || new URL(request.url).origin
