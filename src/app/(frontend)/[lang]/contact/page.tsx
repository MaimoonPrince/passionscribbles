import { Mail, MapPin, MessageCircle } from 'lucide-react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ContactForm } from '@/components/contact/contact-form'
import { h2, section, wrap } from '@/components/home/styles'
import { primaryButton } from '@/components/ui/button-styles'
import { getCopy } from '@/content/copy'
import { getPublicSettings } from '@/lib/get-public-settings'
import { isLocale } from '@/lib/i18n'
import { turnstileFromEnv } from '@/lib/turnstile'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params
  return isLocale(lang) ? { title: `${getCopy(lang).contact.title} · Passion Scribbles` } : {}
}

// Contact (docs/05 6.3): the WhatsApp button, the email, the area (never the full address), and a short
// form that appears only once Cloudflare Turnstile is set up (D-044). Everything comes from Settings.
export default async function ContactPage({ params }: Props) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  const copy = getCopy(lang)
  const w = copy.contact
  const settings = await getPublicSettings()
  const turnstile = turnstileFromEnv()

  return (
    <section className={section}>
      <div className={`${wrap} grid gap-12 md:grid-cols-2`}>
        <div className="grid content-start gap-6">
          <h1 className={h2}>{w.title}</h1>
          <p className="max-w-[48ch] text-lg text-fg-2">{w.intro}</p>
          {settings.whatsappNumber && (
            <a href={`https://wa.me/${settings.whatsappNumber}`} rel="noopener noreferrer" target="_blank" className={`${primaryButton} justify-self-start`}>
              <MessageCircle aria-hidden className="size-[18px]" />
              {w.whatsapp}
            </a>
          )}
          <dl className="grid gap-4">
            {settings.email && (
              <div className="flex items-start gap-3">
                <Mail aria-hidden className="mt-0.5 size-[18px] shrink-0 text-fg-2" />
                <div>
                  <dt className="font-semibold">{w.email}</dt>
                  <dd>
                    <a href={`mailto:${settings.email}`} className="underline underline-offset-4">{settings.email}</a>
                  </dd>
                </div>
              </div>
            )}
            {settings.publicArea && (
              <div className="flex items-start gap-3">
                <MapPin aria-hidden className="mt-0.5 size-[18px] shrink-0 text-fg-2" />
                <div>
                  <dt className="font-semibold">{w.area}</dt>
                  <dd>{settings.publicArea}</dd>
                </div>
              </div>
            )}
          </dl>
        </div>

        {turnstile && (
          <div className="rounded-card border border-line bg-surface p-6">
            <h2 className="mb-5 text-2xl font-extrabold text-fg">{w.formTitle}</h2>
            <ContactForm lang={lang} siteKey={turnstile.siteKey} words={w} />
          </div>
        )}
      </div>
    </section>
  )
}
