import config from '@payload-config'
import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'

import { InvoiceSheet } from '@/components/invoice/invoice-sheet'
import { PrintButton } from '@/components/invoice/print-button'
import { getCopy } from '@/content/copy'
import { invoiceCopy } from '@/content/copy/invoice'
import { isLocale } from '@/lib/i18n'
import { customerInvoice } from '@/lib/invoice/customer'
import { findInvoiceByTokenHash } from '@/lib/invoice/load'
import { clientIp, dbCounterStore, limit } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic' // private, per order: never cached or prerendered

export const metadata: Metadata = { robots: { index: false, follow: false } }

// The customer's invoice (docs/05 8.4; plan R6 step 8): the invoice zone only, no parcel labels.
// The token is the private order link or the emailed invoice link. next.config.ts sends no referrer
// and noindex for every /[lang]/order/ address.
type Props = { params: Promise<{ lang: string; token: string }> }

export default async function InvoicePage({ params }: Props) {
  const { lang, token } = await params
  if (!isLocale(lang)) notFound()

  const payload = await getPayload({ config })
  const ip = clientIp(await headers())
  const res = await customerInvoice(token, {
    rateLimit: () => limit(dbCounterStore(payload), { name: 'invoice', subject: ip, max: 60, windowSeconds: 600, secret: process.env.PAYLOAD_SECRET ?? '' }),
    findByTokenHash: (hash) => findInvoiceByTokenHash(payload, hash),
    log: (message) => console.warn(message),
  })
  const w = getCopy(lang).order
  if (!res.ok && res.reason === 'rate_limited') return <p className="mx-auto max-w-[680px] px-4 py-10">{w.invoiceTooMany}</p>
  if (!res.ok) notFound()

  return (
    <div className="invoice-screen">
      <div className="invoice-noprint mx-auto mb-6 flex max-w-[210mm] flex-wrap items-center gap-4">
        <PrintButton label={w.invoicePrint} />
        <p className="text-sm text-storm">{w.invoiceHint}</p>
      </div>
      <InvoiceSheet invoice={res.invoice} words={invoiceCopy} />
    </div>
  )
}
