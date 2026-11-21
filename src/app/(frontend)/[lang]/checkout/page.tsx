import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { CheckoutForm } from '@/components/checkout/checkout-form'
import { getCopy } from '@/content/copy'
import { getPublicSettings } from '@/lib/get-public-settings'
import { isLocale } from '@/lib/i18n'
import { INDIAN_STATES } from '@/lib/orders/details'
import { razorpayFromEnv } from '@/lib/payments/razorpay'

export const dynamic = 'force-dynamic' // which payment paths are on depends on Settings and the keys

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params
  if (!isLocale(lang)) return {}
  return { title: `${getCopy(lang).checkout.title} · Passion Scribbles`, robots: { index: false } }
}

function onlineIsOn(): boolean {
  try {
    return Boolean(razorpayFromEnv())
  } catch {
    return false // a misconfigured fake client: offer no online payment rather than break the page
  }
}

// Checkout (docs/05 8.1). No login, ever: guest checkout is the only kind until accounts (phase 6b).
// No heavy effect on this page (AGENTS.md design rules).
export default async function CheckoutPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  const copy = getCopy(lang)
  const settings = await getPublicSettings()

  return (
    <div className="mx-auto grid max-w-[680px] gap-8 px-4 py-10">
      <h1 className="text-[clamp(2rem,4.5vw,3.25rem)] font-extrabold leading-[1.05] text-slate">{copy.checkout.title}</h1>
      <CheckoutForm
        lang={lang}
        words={{ ...copy.checkout, formats: copy.product.formats, styles: copy.card.styles }}
        states={INDIAN_STATES}
        options={{ online: onlineIsOn(), whatsapp: Boolean(settings.whatsappNumber) }}
      />
    </div>
  )
}
