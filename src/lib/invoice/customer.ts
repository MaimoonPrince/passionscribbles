import { InvoiceError, toInvoice, type Invoice, type InvoiceSource } from '@/lib/invoice/model'
import { hashToken } from '@/lib/orders/token'
import type { LimitResult } from '@/lib/rate-limit'

// The customer's invoice page, /[lang]/order/<token>/invoice (plan R6 step 8). The token is the
// private order link or the private invoice link; both are stored only as SHA-256 hashes, and one
// exact-match lookup finds the order. The customer's copy has no parcel labels.

export type CustomerInvoiceDeps = {
  rateLimit: () => Promise<LimitResult>
  findByTokenHash: (hash: string) => Promise<InvoiceSource | null>
  log: (message: string) => void
}
type Result = { ok: true; invoice: Invoice } | { ok: false; reason: 'not_found' | 'rate_limited' }

const TOKEN = /^[A-Za-z0-9_-]{20,100}$/
const notFound: Result = { ok: false, reason: 'not_found' }

export async function customerInvoice(token: string, d: CustomerInvoiceDeps): Promise<Result> {
  if (!(await d.rateLimit()).ok) return { ok: false, reason: 'rate_limited' }
  if (!TOKEN.test(token)) return notFound

  const source = await d.findByTokenHash(hashToken(token))
  if (!source) return notFound
  try {
    return { ok: true, invoice: toInvoice(source, 'customer') }
  } catch (error) {
    if (!(error instanceof InvoiceError)) throw error
    // Not paid yet is normal; stored sums that disagree are a bug worth seeing (order code only).
    if (error.code !== 'not_invoiced') d.log(`[invoice] refused for ${source.code}: ${error.code}`)
    return notFound
  }
}
