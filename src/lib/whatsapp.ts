import { getCopy, type Copy } from '@/content/copy'
import type { Format, Style } from '@/lib/catalogue/buy-box'
import type { Locale } from '@/lib/i18n'
import { formatInr } from '@/lib/money'

// Click-to-chat (docs/05 8.2; D-017). The message carries the order code, the items, the total and
// the payment choice: never a name, phone, email or address, because it travels in a URL. The founder
// looks the rest up in admin by the code.

type Words = Copy['whatsapp'] & { formats: Record<Format, string>; styles: Record<Style, string> }
type Item = { title: string; format: Format; style?: Style | null; quantity: number }
export type MessageInput = { code: string; items: Item[]; totalPaise: number; payment: 'upi' | 'paid-online' }

const fill = (t: string, v: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '')

// "• English Handwriting Workbook (Hard copy, Slanting) × 1", in the reader's language.
export const itemLine = (i: Item, w: Pick<Words, 'formats' | 'styles'>): string =>
  `• ${i.title} (${[w.formats[i.format], i.style ? w.styles[i.style] : null].filter(Boolean).join(', ')}) × ${i.quantity}`

export function orderMessage({ code, items, totalPaise, payment }: MessageInput, w: Words): string {
  const lines = items.map((i) => itemLine(i, w))
  return [
    fill(w.greeting, { code }),
    ...lines,
    fill(w.total, { total: formatInr(totalPaise) }),
    payment === 'upi' ? w.payUpi : w.paidOnline,
  ].join('\n')
}

// Builds the message from an order record by picking only the fields it may carry.
type OrderLike = { code: string; paymentChoice: 'online' | 'whatsapp'; totalPaise?: number | null; items?: { title?: string | null; format?: Format | null; style?: Style | null; quantity?: number | null }[] | null }
export function messageFromOrder(order: OrderLike, paid: boolean, w: Words): string {
  const items = (order.items ?? []).map((i) => ({ title: i.title ?? '', format: i.format ?? 'hardcopy', style: i.style ?? null, quantity: i.quantity ?? 1 }))
  const payment = order.paymentChoice === 'online' && paid ? 'paid-online' : 'upi'
  return orderMessage({ code: order.code, items, totalPaise: order.totalPaise ?? 0, payment }, w)
}

// wa.me needs the number as digits with the country code (Settings validates it the same way).
export function whatsappLink(number: string | null | undefined, message: string): string | null {
  if (!number || !/^\d{11,15}$/.test(number)) return null
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`
}

// "Send tracking on WhatsApp" from admin (docs/05 8.3): a message to the customer with the order code,
// courier and tracking number, in their language. The founder taps the link and presses send.
export function trackingWhatsappLink(phone: string, t: { code: string; courier: string; tracking: string }, lang: Locale): string | null {
  return whatsappLink(phone, fill(getCopy(lang).whatsapp.trackingMessage, t))
}
