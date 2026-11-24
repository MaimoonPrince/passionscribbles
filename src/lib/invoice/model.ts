import type { Format, Style } from '@/lib/catalogue/buy-box'
import { formatInvoiceDate } from '@/lib/invoice/format'
import { sellerSnapshot, type InvoiceSeller } from '@/lib/invoice/seller'
import { amountInWords } from '@/lib/invoice/words'
import type { OrderStatus } from '@/lib/orders/state'

// What an invoice shows (docs/05 8.4; plan R6 step 6), built only from the stored order: the items
// and totals copied at checkout, the number, date and seller frozen at payment. It takes no product
// or price input, so a later catalogue change can't alter an issued invoice. Every shown field is
// picked by name, so nothing else on the order record (email, token hashes, history) can leak.
// Money stays in paise here; the sheet formats it.

type Item = { title: string; format: Format; style: Style | null; quantity: number; unitPaise: number; linePaise: number }
type Address = { line1: string; line2?: string | null; city: string; state: string; pin: string }

export type InvoiceSource = {
  code: string
  status: OrderStatus
  paymentChoice: 'online' | 'whatsapp'
  providerPaymentId: string | null
  upiReference: string | null
  invoiceNumber: string | null
  invoicedAt: string | null
  invoiceSeller: InvoiceSeller | null
  items: Item[]
  subtotalPaise: number
  shippingPaise: number
  totalPaise: number
  name: string
  phone: string
  email: string
  address: Address | null
}

export type Labels = { from: InvoiceSeller; to: { name: string; lines: string[]; pin: string; phone: string }; orderCode: string }

export type Invoice = {
  number: string
  date: string
  orderCode: string
  seller: InvoiceSeller
  billTo: { name: string; lines: string[] }
  items: Item[]
  subtotalPaise: number
  shippingPaise: number
  totalPaise: number
  totalInWords: string
  payment: { method: 'online' | 'upi'; reference: string | null }
  labels: Labels | null // the cut-off parcel labels: staff copy of a hard-copy order only
}

export type InvoiceErrorCode = 'not_invoiced' | 'line_mismatch' | 'subtotal_mismatch' | 'total_mismatch' | 'not_whole_paise'
export class InvoiceError extends Error {
  constructor(readonly code: InvoiceErrorCode) {
    super(`Invoice refused: ${code}`)
  }
}

const INVOICED: OrderStatus[] = ['paid', 'shipped', 'delivered', 'refunded']
const whole = (n: number) => Number.isSafeInteger(n) && n >= 0

// Refuses to show an invoice whose stored numbers don't add up, rather than print a wrong one.
function checkSums(o: InvoiceSource) {
  const amounts = [o.subtotalPaise, o.shippingPaise, o.totalPaise, ...o.items.flatMap((i) => [i.unitPaise, i.linePaise, i.quantity])]
  if (!amounts.every(whole)) throw new InvoiceError('not_whole_paise')
  if (!o.items.length || o.items.some((i) => i.quantity < 1 || i.linePaise !== i.unitPaise * i.quantity)) throw new InvoiceError('line_mismatch')
  if (o.items.reduce((sum, i) => sum + i.linePaise, 0) !== o.subtotalPaise) throw new InvoiceError('subtotal_mismatch')
  if (o.subtotalPaise + o.shippingPaise !== o.totalPaise) throw new InvoiceError('total_mismatch')
}

export function toInvoice(o: InvoiceSource, copy: 'customer' | 'staff'): Invoice {
  if (!o.invoiceNumber || !o.invoicedAt || !INVOICED.includes(o.status)) throw new InvoiceError('not_invoiced')
  checkSums(o)

  const hardCopy = o.items.some((i) => i.format === 'hardcopy')
  const a = hardCopy ? o.address : null
  const street = a ? [a.line1, a.line2].filter((l): l is string => Boolean(l && l.trim())) : []
  const seller = o.invoiceSeller ?? sellerSnapshot({})

  return {
    number: o.invoiceNumber,
    date: formatInvoiceDate(new Date(o.invoicedAt)),
    orderCode: o.code,
    seller,
    billTo: { name: o.name, lines: a ? [...street, `${a.city}, ${a.state} ${a.pin}`] : [] },
    items: o.items.map((i) => ({ title: i.title, format: i.format, style: i.style, quantity: i.quantity, unitPaise: i.unitPaise, linePaise: i.linePaise })),
    subtotalPaise: o.subtotalPaise,
    shippingPaise: o.shippingPaise,
    totalPaise: o.totalPaise,
    totalInWords: amountInWords(o.totalPaise),
    payment: o.paymentChoice === 'online' ? { method: 'online', reference: o.providerPaymentId } : { method: 'upi', reference: o.upiReference },
    labels:
      copy === 'staff' && a
        ? { from: seller, to: { name: o.name, lines: [...street, `${a.city}, ${a.state}`], pin: a.pin, phone: o.phone }, orderCode: o.code }
        : null,
  }
}
