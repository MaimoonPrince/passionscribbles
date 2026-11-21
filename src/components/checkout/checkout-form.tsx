'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'

import { Field, SelectField } from '@/components/checkout/field'
import { Summary } from '@/components/checkout/summary'
import { primaryButton, quietButton } from '@/components/ui/button-styles'
import type { Copy } from '@/content/copy'
import { readBag, writeBag } from '@/lib/bag/browser'
import type { Format, Style } from '@/lib/catalogue/buy-box'
import type { Quote } from '@/lib/checkout/price'
import type { Locale } from '@/lib/i18n'
import { payWithRazorpay } from '@/lib/payments/checkout-js'

type Words = Copy['checkout'] & { formats: Record<Format, string>; styles: Record<Style, string> }
type Props = { lang: Locale; words: Words; states: readonly string[]; options: { online: boolean; whatsapp: boolean } }
type Choice = 'online' | 'whatsapp'

const ids = () => readBag().map((l) => ({ variantId: l.variantId, quantity: l.quantity }))
const UNAVAILABLE = ['unknown_item', 'out_of_stock', 'pdf_quantity', 'too_large']

// The details form and "Place order" (docs/05 8.1 steps 2–4). The browser sends what is in the bag
// (ids and quantities) and who it is for; the server prices and saves the order.
export function CheckoutForm({ lang, words, states, options }: Props) {
  const router = useRouter()
  const [quote, setQuote] = useState<Quote | 'empty' | 'changed' | null>(null)
  const [choice, setChoice] = useState<Choice | null>(options.online ? 'online' : options.whatsapp ? 'whatsapp' : null)
  const [bad, setBad] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    async function load() {
      const items = ids()
      if (!items.length) return setQuote('empty')
      const res = await fetch('/api/bag/quote', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ items }) })
      setQuote(res.ok ? ((await res.json()) as Quote) : 'changed')
    }
    load().catch(() => setQuote('changed'))
  }, [])

  if (quote === null) return <p role="status" className="text-storm">{words.loading}</p>
  if (quote === 'empty' || quote === 'changed') {
    return (
      <div className="grid justify-items-start gap-4">
        <p>{quote === 'empty' ? words.emptyBag : words.checkBag}</p>
        <Link href={quote === 'empty' ? `/${lang}/workbooks` : `/${lang}/bag`} className={quietButton}>{quote === 'empty' ? words.browse : words.viewBag}</Link>
      </div>
    )
  }
  const hasHardCopy = quote.lines.some((l) => l.format === 'hardcopy')

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const get = (k: string) => String(f.get(k) ?? '')
    const body = {
      items: ids(),
      name: get('name'),
      phone: get('phone'),
      email: get('email'),
      ...(hasHardCopy ? { address: { line1: get('address.line1'), line2: get('address.line2'), city: get('address.city'), state: get('address.state'), pin: get('address.pin') } } : {}),
      consent: f.get('consent') === 'on',
      paymentChoice: choice,
      language: lang,
    }
    setBusy(true)
    setError(null)
    setBad([])
    try {
      const res = await fetch('/api/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      const data = (await res.json()) as {
        code?: string
        token?: string
        error?: string
        fields?: string[]
        payment?: { keyId: string; razorpayOrderId: string; amount: number; currency: string } | null
      }
      // Pay online: the order is saved; Razorpay's popup takes the payment, then the server checks it.
      if (res.status === 201 && data.token && data.code && data.payment) {
        writeBag([])
        const prefill = { name: body.name, email: body.email, contact: body.phone }
        const result = await payWithRazorpay({ ...data.payment, code: data.code, prefill }).catch(() => ({ kind: 'dismissed' as const }))
        if (result.kind === 'paid') {
          await fetch('/api/payments/razorpay/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(result.response) }).catch(() => null)
          return router.push(`/${lang}/order/${data.token}?confirm=1`) // the order page says "Confirming…" and checks
        }
        return router.push(`/${lang}/order/${data.token}`) // closed: the order page offers "Pay now"
      }
      // Saved (201), or saved but Razorpay could not start (502): either way the order page takes over.
      if ((res.status === 201 || res.status === 502) && data.token) {
        writeBag([])
        return router.push(`/${lang}/order/${data.token}`)
      }
      if (res.status === 400) setBad(data.fields ?? [])
      setError(
        res.status === 400 ? words.errors.fields : res.status === 429 ? words.errors.rateLimited : UNAVAILABLE.includes(data.error ?? '') ? words.errors.unavailable : words.errors.generic,
      )
    } catch {
      setError(words.errors.generic)
    }
    setBusy(false)
  }

  const card = 'flex cursor-pointer gap-3 rounded-chip border border-mist bg-paper p-4 has-[:checked]:border-slate has-[:checked]:bg-paper-2 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-crystal'

  return (
    <div className="grid gap-8">
      <Summary quote={quote} words={words} />
      {!choice ? (
        <p className="rounded-chip border border-dashed border-mist p-4">{words.noPayment}</p>
      ) : (
        <form onSubmit={submit} className="grid gap-8">
          <fieldset className="grid gap-4">
            <legend className="mb-4 text-xl font-extrabold">{words.contactTitle}</legend>
            <Field name="name" label={words.name} hint={words.englishHint} invalid={bad.includes('name')} required autoComplete="name" maxLength={80} />
            <Field name="phone" label={words.phone} hint={words.phoneHint} invalid={bad.includes('phone')} required type="tel" inputMode="tel" autoComplete="tel" maxLength={20} />
            <Field name="email" label={words.email} invalid={bad.includes('email')} required type="email" inputMode="email" autoComplete="email" maxLength={254} />
          </fieldset>

          {hasHardCopy && (
            <fieldset className="grid gap-4">
              <legend className="mb-2 text-xl font-extrabold">{words.addressTitle}</legend>
              <p className="text-storm">{words.englishHint} {words.indiaOnly}</p>
              <Field name="address.line1" label={words.line1} invalid={bad.includes('address.line1')} required autoComplete="address-line1" maxLength={100} />
              <Field name="address.line2" label={words.line2} invalid={bad.includes('address.line2')} autoComplete="address-line2" maxLength={100} />
              <Field name="address.city" label={words.city} invalid={bad.includes('address.city')} required autoComplete="address-level2" maxLength={50} />
              <SelectField name="address.state" label={words.state} invalid={bad.includes('address.state')} required defaultValue="" autoComplete="address-level1">
                <option value="" disabled>{words.chooseState}</option>
                {states.map((s) => <option key={s} value={s}>{s}</option>)}
              </SelectField>
              <Field name="address.pin" label={words.pin} invalid={bad.includes('address.pin')} required inputMode="numeric" autoComplete="postal-code" pattern="[1-9][0-9]{5}" maxLength={6} />
            </fieldset>
          )}

          <fieldset className="grid gap-3">
            <legend className="mb-4 text-xl font-extrabold">{words.payTitle}</legend>
            {(['online', 'whatsapp'] as const).filter((c) => options[c]).map((c) => (
              <label key={c} className={card}>
                <input type="radio" name="payment" value={c} checked={choice === c} onChange={() => setChoice(c)} className="mt-1 size-5 accent-slate" />
                <span className="grid gap-0.5">
                  <span className="font-semibold">{c === 'online' ? words.payOnline : words.payWhatsapp}</span>
                  <span className="text-storm">{c === 'online' ? words.payOnlineNote : words.payWhatsappNote}</span>
                </span>
              </label>
            ))}
          </fieldset>

          <div className="grid gap-2">
            <label className="flex gap-3">
              <input type="checkbox" name="consent" required aria-invalid={bad.includes('consent')} className="mt-1 size-5 shrink-0 accent-slate" />
              <span>{words.consent}</span>
            </label>
            <p className="pl-8 text-sm">
              <Link href={`/${lang}/terms`} className="underline underline-offset-2">{words.terms}</Link> · <Link href={`/${lang}/privacy`} className="underline underline-offset-2">{words.privacy}</Link>
            </p>
          </div>

          {error && <p role="alert" className="rounded-chip border-2 border-ink p-3 font-semibold">{error}</p>}
          <button type="submit" disabled={busy} className={`${primaryButton} w-full disabled:opacity-60`}>{busy ? words.placing : words.placeOrder}</button>
        </form>
      )}
    </div>
  )
}
