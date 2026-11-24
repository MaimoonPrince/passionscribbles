import config from '@payload-config'
import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'

import { InvoiceSheet } from '@/components/invoice/invoice-sheet'
import { PrintButton } from '@/components/invoice/print-button'
import { invoiceCopy as w } from '@/content/copy/invoice'
import { findInvoiceById } from '@/lib/invoice/load'
import { staffInvoice } from '@/lib/invoice/staff'

export const dynamic = 'force-dynamic' // per staff member and order: never cached

export const metadata: Metadata = { robots: { index: false, follow: false } }

// The staff print page (docs/05 8.3–8.4; plan R6 step 10): the A4 invoice with the cut line and both
// parcel labels. Signed-in Owner and Fulfilment staff only (Payload's own login); everyone else gets
// 404. next.config.ts sends no referrer and noindex here. In English, like the admin.
type Props = { params: Promise<{ id: string }> }

export default async function StaffPrintPage({ params }: Props) {
  const { id } = await params
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  const res = await staffInvoice(id, { user, findById: (orderId) => findInvoiceById(payload, orderId) })

  if (!res.ok && res.reason === 'not_found') notFound()
  if (!res.ok) return <p className="mx-auto max-w-[680px] px-4 py-10">{w.refused.replace('{reason}', res.reason)}</p>

  return (
    <div className="invoice-screen">
      <div className="invoice-noprint mx-auto mb-6 grid max-w-[210mm] gap-3">
        <div className="flex flex-wrap items-center gap-4">
          <PrintButton label={w.print} />
          <p className="text-sm text-storm">{w.printHint}</p>
        </div>
        {res.sellerMissing && <p role="alert" className="rounded-chip border border-mist bg-paper-2 px-4 py-3">{w.sellerMissing}</p>}
        {res.labelTooLong && <p role="alert" className="rounded-chip border border-mist bg-paper-2 px-4 py-3">{w.labelTooLong}</p>}
      </div>
      <InvoiceSheet invoice={res.invoice} words={w} />
    </div>
  )
}
