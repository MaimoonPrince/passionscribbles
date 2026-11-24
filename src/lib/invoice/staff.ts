import { hasRole, type Role } from '@/access/users'
import { labelFits } from '@/lib/invoice/label-fit'
import { InvoiceError, toInvoice, type Invoice, type InvoiceErrorCode, type InvoiceSource } from '@/lib/invoice/model'

// The staff print page, /[lang]/staff/orders/<id>/print (plan R6 step 10): the whole A4 sheet with
// the cut line and both parcel labels. Owner and Fulfilment only (docs/05 8.3: Fulfilment prints labels).

type Account = { id: number | string; role?: Role | string | null; collection?: string } | null

// Only staff accounts (the `users` collection) with a role that handles orders. Customer accounts
// (phase 6b) live in another collection and never pass, whatever their fields say.
export const canPrintOrder = (user: Account): boolean =>
  Boolean(user && user.collection === 'users' && hasRole(user as { id: number | string; role?: Role | null }, 'owner', 'fulfilment'))

type Deps = { user: Account; findById: (id: string) => Promise<InvoiceSource | null> }
type Result = { ok: true; invoice: Invoice; sellerMissing: boolean; labelTooLong: boolean } | { ok: false; reason: 'not_found' | Exclude<InvoiceErrorCode, 'not_invoiced'> }

export async function staffInvoice(id: string, d: Deps): Promise<Result> {
  if (!canPrintOrder(d.user) || !/^\d{1,12}$/.test(id)) return { ok: false, reason: 'not_found' }
  const source = await d.findById(id)
  if (!source) return { ok: false, reason: 'not_found' }
  try {
    const invoice = toInvoice(source, 'staff')
    return {
      ok: true,
      invoice,
      sellerMissing: !invoice.seller.name || !invoice.seller.addressLine1,
      labelTooLong: invoice.labels ? !labelFits(invoice.labels.to) : false,
    }
  } catch (error) {
    if (!(error instanceof InvoiceError)) throw error
    return { ok: false, reason: error.code === 'not_invoiced' ? 'not_found' : error.code }
  }
}
