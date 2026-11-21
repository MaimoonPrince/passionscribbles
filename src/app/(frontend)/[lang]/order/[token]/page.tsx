import config from '@payload-config'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'

import { OrderView } from '@/components/order/order-view'
import { getCopy } from '@/content/copy'
import { getPublicSettings } from '@/lib/get-public-settings'
import { isLocale } from '@/lib/i18n'
import { findOrderByTokenHash } from '@/lib/orders/db'
import { toPublicOrder } from '@/lib/orders/status'
import { hashToken } from '@/lib/orders/token'
import { razorpayFromEnv } from '@/lib/payments/razorpay'
import { messageFromOrder, whatsappLink } from '@/lib/whatsapp'

export const dynamic = 'force-dynamic' // private, per order: never cached or prerendered

export const metadata: Metadata = { robots: { index: false, follow: false } }

// The private order page (docs/05 8.1). The token in the address is the only key; it is looked up
// by its hash. next.config.ts adds Referrer-Policy: no-referrer and X-Robots-Tag: noindex here.
export default async function OrderPage({ params }: { params: Promise<{ lang: string; token: string }> }) {
  const { lang, token } = await params
  if (!isLocale(lang) || !/^[A-Za-z0-9_-]{20,100}$/.test(token)) notFound()

  const payload = await getPayload({ config })
  const order = await findOrderByTokenHash(payload, hashToken(token))
  if (!order) notFound()

  const copy = getCopy(lang)
  const settings = await getPublicSettings()
  const waWords = { ...copy.whatsapp, formats: copy.product.formats, styles: copy.card.styles }
  const publicOrder = toPublicOrder(order, razorpayFromEnv()?.keyId ?? null)

  return (
    <div className="mx-auto max-w-[680px] px-4 py-10">
      <OrderView
        order={publicOrder}
        words={{ ...copy.order, summary: { ...copy.checkout, formats: copy.product.formats, styles: copy.card.styles } }}
        whatsapp={{
          upi: whatsappLink(settings.whatsappNumber, messageFromOrder(publicOrder, false, waWords)),
          paid: whatsappLink(settings.whatsappNumber, messageFromOrder(publicOrder, true, waWords)),
        }}
      />
    </div>
  )
}
