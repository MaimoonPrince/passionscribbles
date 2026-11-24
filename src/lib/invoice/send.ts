import { hasRole, type Role } from '@/access/users'
import { getCopy } from '@/content/copy'
import type { Locale } from '@/lib/i18n'
import { whatsappLink } from '@/lib/whatsapp'

// "Send invoice on WhatsApp" (docs/05 8.3; plan R6 step 11). POST /api/orders/:id/invoice-link makes a
// fresh private invoice link (the previous one stops working) and answers with a wa.me link to the
// customer's number. The admin button then shows that link for the founder to tap and send: phones
// block WhatsApp opened from script after a wait (docs/05 8.2). The message carries the order code and
// the link only.

export type LinkOrder = { id: number | string; code: string; phone: string; language: Locale; invoiceNumber: string | null }
export type InvoiceLinkDeps = {
  user: { id: number | string; role?: Role | null } | null
  sameOrigin: boolean
  findOrder: (id: string) => Promise<LinkOrder | null>
  rotate: (id: number | string) => Promise<string> // returns the new token; only its hash is stored
  siteUrl: string
}
type Result = { status: number; body: { whatsappUrl?: string; error?: string } }

const fill = (t: string, v: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '')

export async function runInvoiceLink(id: string, d: InvoiceLinkDeps): Promise<Result> {
  if (!d.sameOrigin || !d.user || !hasRole(d.user, 'owner', 'fulfilment')) return { status: 403, body: { error: 'forbidden' } }
  if (!/^\d{1,12}$/.test(id)) return { status: 404, body: { error: 'not_found' } }

  const o = await d.findOrder(id)
  if (!o) return { status: 404, body: { error: 'not_found' } }
  if (!o.invoiceNumber) return { status: 409, body: { error: 'no_invoice' } }
  if (!whatsappLink(o.phone, '')) return { status: 409, body: { error: 'no_whatsapp_number' } }

  const token = await d.rotate(o.id)
  const link = `${d.siteUrl}/${o.language}/order/${token}/invoice`
  const message = fill(getCopy(o.language).whatsapp.invoiceMessage, { code: o.code, link })
  return { status: 200, body: { whatsappUrl: whatsappLink(o.phone, message)! } }
}
