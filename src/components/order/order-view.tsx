import type { ComponentProps, ReactNode } from 'react'

import { Summary } from '@/components/checkout/summary'
import { primaryButton, quietButton } from '@/components/ui/button-styles'
import type { Copy } from '@/content/copy'
import type { PublicOrder } from '@/lib/orders/status'

type Words = Copy['order'] & { summary: ComponentProps<typeof Summary>['words'] }
type Props = { order: PublicOrder; words: Words; whatsapp: { upi: string | null; paid: string | null }; action?: ReactNode; invoiceHref?: string }

// The private order page's content (docs/05 8.1). Only what PublicOrder carries: no name, phone, email
// or address. The WhatsApp button is a plain link, opened by a real tap (docs/05 8.2).
export function OrderView({ order, words, whatsapp, action, invoiceHref }: Props) {
  const pending = order.status === 'pending'
  const key: keyof Words['status'] =
    order.status !== 'pending' ? order.status : order.paymentChoice === 'online' ? 'pendingOnline' : 'pendingWhatsapp'
  // Pay on WhatsApp while pending; an online order once it is paid. Nothing to send after that.
  const wa =
    pending && order.paymentChoice === 'whatsapp' ? { href: whatsapp.upi, label: words.continueWhatsapp }
    : order.status === 'paid' && order.paymentChoice === 'online' ? { href: whatsapp.paid, label: words.sendWhatsapp }
    : null

  return (
    <div className="grid gap-8">
      <div className="grid gap-3">
        <h1 className="text-[clamp(2rem,4.5vw,3.25rem)] font-extrabold leading-[1.05] text-slate">{words.title.replace('{code}', order.code)}</h1>
        <p className="justify-self-start rounded-pill border border-mist bg-paper-2 px-4 py-1.5 font-semibold">{words.status[key]}</p>
        <p>{words.note[key]}</p>
        {order.items.some((i) => i.format === 'pdf') && <p className="text-storm">{words.pdfNote}</p>}
      </div>

      {action}
      {wa?.href && (
        <a href={wa.href} className={`${primaryButton} w-full`} rel="noopener noreferrer" target="_blank">
          {wa.label}
        </a>
      )}

      {order.hasInvoice && invoiceHref && (
        <a href={invoiceHref} className={`${quietButton} w-full`}>
          {words.viewInvoice}
        </a>
      )}

      <Summary quote={{ lines: order.items, subtotalPaise: order.subtotalPaise, shippingPaise: order.shippingPaise, totalPaise: order.totalPaise }} words={words.summary} />

      <p className="text-sm text-storm">{words.privateLink}</p>
    </div>
  )
}
