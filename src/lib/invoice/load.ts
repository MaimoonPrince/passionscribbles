import type { Payload } from 'payload'

import type { InvoiceSource } from '@/lib/invoice/model'
import type { InvoiceSeller } from '@/lib/invoice/seller'
import type { OrderStatus } from '@/lib/orders/state'
import type { Order } from '@/payload-types'

// Reading invoices from the database (plan R6). Server only.

// The order row → what an invoice may use, field by field (token hashes, history and staff notes stay behind).
export function invoiceSourceFrom(o: Order): InvoiceSource {
  const a = o.address
  return {
    code: o.code,
    status: o.status as OrderStatus,
    paymentChoice: o.paymentChoice,
    providerPaymentId: o.providerPaymentId ?? null,
    upiReference: o.upiReference ?? null,
    invoiceNumber: o.invoiceNumber ?? null,
    invoicedAt: o.invoicedAt ?? null,
    invoiceSeller: (o.invoiceSeller as InvoiceSeller | null | undefined) ?? null,
    items: (o.items ?? []).map((i) => ({
      title: i.title ?? '',
      format: i.format ?? 'hardcopy',
      style: i.style ?? null,
      quantity: i.quantity ?? 0,
      unitPaise: i.unitPaise ?? 0,
      linePaise: i.linePaise ?? 0,
    })),
    subtotalPaise: o.subtotalPaise ?? 0,
    shippingPaise: o.shippingPaise ?? 0,
    totalPaise: o.totalPaise ?? 0,
    name: o.name,
    phone: o.phone,
    email: o.email,
    address: a?.line1 ? { line1: a.line1, line2: a.line2 ?? null, city: a.city ?? '', state: a.state ?? '', pin: a.pin ?? '' } : null,
  }
}

// By the hash of either private link (the order link or the invoice link). Exactly one match, or none.
export async function findInvoiceByTokenHash(payload: Payload, hash: string): Promise<InvoiceSource | null> {
  const { docs } = await payload.find({
    collection: 'orders',
    where: { or: [{ accessTokenHash: { equals: hash } }, { invoiceTokenHash: { equals: hash } }] },
    limit: 2,
    depth: 0,
    overrideAccess: true,
  })
  return docs.length === 1 ? invoiceSourceFrom(docs[0]) : null
}

// By the order's database id, for the staff print page (which checks the role first).
export async function findInvoiceById(payload: Payload, id: string): Promise<InvoiceSource | null> {
  const o = await payload.findByID({ collection: 'orders', id: Number(id), depth: 0, overrideAccess: true, disableErrors: true })
  return o ? invoiceSourceFrom(o) : null
}
