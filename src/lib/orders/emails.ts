import { getCopy } from '@/content/copy'
import { adminCopy } from '@/content/copy/admin'
import type { Format, Style } from '@/lib/catalogue/buy-box'
import type { Email } from '@/lib/email'
import type { Locale } from '@/lib/i18n'
import { formatInr } from '@/lib/money'
import { itemLine } from '@/lib/whatsapp'

// The order emails (plan R5 step 19), as plain text. The founder's carry no customer details (she
// looks them up in admin by the code); the customer's go to the address they typed, in their language.

export type EmailOrder = {
  id: number | string
  code: string
  paymentChoice: 'online' | 'whatsapp'
  language: Locale
  items: { title: string; format: Format; style: Style | null; quantity: number }[]
  totalPaise: number
  email: string
  courier?: string | null
  trackingNumber?: string | null
  invoiceNumber?: string | null
}

const fill = (t: string, v: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '')
const itemsIn = (o: EmailOrder, lang: Locale) => {
  const c = getCopy(lang)
  return o.items.map((i) => itemLine(i, { formats: c.product.formats, styles: c.card.styles }))
}
const adminLink = (o: EmailOrder, site: string) => `${site}/admin/collections/orders/${o.id}`

export function founderNewOrder(o: EmailOrder, to: string, site: string): Email {
  const w = adminCopy.email
  return {
    to,
    subject: fill(w.newSubject, { code: o.code, total: formatInr(o.totalPaise), choice: w.choices[o.paymentChoice] }),
    text: [w.newIntro, '', ...itemsIn(o, 'en'), '', w.openInAdmin, adminLink(o, site)].join('\n'),
  }
}

export function founderPaid(o: EmailOrder, to: string, site: string): Email {
  const w = adminCopy.email
  return {
    to,
    subject: fill(w.paidSubject, { code: o.code, total: formatInr(o.totalPaise) }),
    text: [w.paidIntro, '', w.openInAdmin, adminLink(o, site)].join('\n'),
  }
}

export function customerOrderSaved(o: EmailOrder, orderLink: string): Email {
  const w = getCopy(o.language).email
  return {
    to: o.email,
    subject: fill(w.savedSubject, { code: o.code }),
    text: [
      fill(w.savedIntro, { code: o.code }),
      '',
      ...itemsIn(o, o.language),
      fill(w.total, { total: formatInr(o.totalPaise) }),
      '',
      o.paymentChoice === 'whatsapp' ? w.whatsappNext : w.onlineNext,
      '',
      w.orderLink,
      orderLink,
      '',
      w.signoff,
    ].join('\n'),
  }
}

// "Find my order": one email with a fresh private link to each of their orders.
export function customerOrderLinks(to: string, lang: Locale, links: { code: string; link: string }[]): Email {
  const w = getCopy(lang).email
  return { to, subject: w.linksSubject, text: [w.linksIntro, '', ...links.map((l) => `${l.code}: ${l.link}`), '', w.signoff].join('\n') }
}

export function customerShipped(o: EmailOrder): Email {
  const w = getCopy(o.language).email
  return {
    to: o.email,
    subject: fill(w.shippedSubject, { code: o.code }),
    text: [
      fill(w.shippedIntro, { code: o.code }),
      '',
      fill(w.courier, { courier: o.courier ?? '' }),
      fill(w.tracking, { tracking: o.trackingNumber ?? '' }),
      '',
      w.signoff,
    ].join('\n'),
  }
}

// The invoice, once the order is paid (plan R6 step 9): its number and the private invoice link.
export function customerInvoice(o: EmailOrder, invoiceLink: string): Email {
  const w = getCopy(o.language).email
  return {
    to: o.email,
    subject: fill(w.invoiceSubject, { code: o.code }),
    text: [fill(w.invoiceIntro, { code: o.code }), '', fill(w.invoiceNumber, { number: o.invoiceNumber ?? '' }), '', w.invoiceLink, invoiceLink, '', w.signoff].join('\n'),
  }
}
