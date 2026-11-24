// Invoice numbers, dates and amounts (docs/05 8.4; D-018). Invoices count per Indian financial year
// (1 April to 31 March), and the year and date are taken in India's time zone, so a payment at
// 00:30 on 1 April in Chennai starts the new year even though it is still 31 March in UTC.

// The letters before every invoice number, e.g. PS/26-27/0001. [to confirm with the founder]
export const INVOICE_PREFIX = 'PS'

const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000 // India has no daylight saving
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// The calendar date and time in India, read from a Date's UTC fields.
const inIndia = (at: Date): Date => new Date(at.getTime() + IST_OFFSET_MS)

const twoDigits = (n: number) => String(n % 100).padStart(2, '0')

// "26-27" for 1 Apr 2026 to 31 Mar 2027.
export function financialYear(at: Date): string {
  const d = inIndia(at)
  const start = d.getUTCMonth() >= 3 ? d.getUTCFullYear() : d.getUTCFullYear() - 1
  return `${twoDigits(start)}-${twoDigits(start + 1)}`
}

export function formatInvoiceNumber(prefix: string, fy: string, n: number): string {
  if (!Number.isSafeInteger(n) || n < 1) throw new Error(`Invoice counter must be a whole number from 1, got ${n}`)
  return `${prefix}/${fy}/${String(n).padStart(4, '0')}`
}

// "14 Nov 2026", the date in India.
export function formatInvoiceDate(at: Date): string {
  const d = inIndia(at)
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}

// "₹1,800.00": an invoice always shows the paise, unlike the shop's prices.
export function formatInvoiceAmount(paise: number): string {
  if (!Number.isSafeInteger(paise)) throw new Error(`Amount must be whole paise, got ${paise}`)
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(paise / 100)
}

// A phone stored as digits with the country code, as a courier reads it: "+91 98765 43210".
export function formatLabelPhone(digits: string | null | undefined): string {
  if (!digits) return ''
  const india = /^91(\d{5})(\d{5})$/.exec(digits)
  return india ? `+91 ${india[1]} ${india[2]}` : `+${digits}`
}
