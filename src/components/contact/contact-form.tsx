'use client'

import Script from 'next/script'
import { useState, type FormEvent } from 'react'

import { Field, SelectField, inputClass } from '@/components/checkout/field'
import { primaryButton } from '@/components/ui/button-styles'
import type { Copy } from '@/content/copy'
import type { Locale } from '@/lib/i18n'
import { TURNSTILE_SCRIPT } from '@/lib/turnstile'

const KINDS = ['general', 'course', 'workbook', 'school', 'other'] as const

// Cloudflare's script, once loaded (src/lib/turnstile.ts). Each token works once, so after any failed
// try the widget is reset and the visitor ticks it again.
declare global {
  interface Window {
    turnstile?: { reset: (widget?: string | HTMLElement) => void }
  }
}
const resetCheck = () => {
  try {
    window.turnstile?.reset()
  } catch {
    // the widget isn't there (script blocked or not loaded yet): nothing to reset
  }
}

// The contact form (docs/05 6.3; plan R7 step 10). Shown only when Turnstile is set up; the server
// checks everything again (src/lib/contact/handler.ts). Cloudflare's widget adds its token to the form.
export function ContactForm({ lang, siteKey, words }: { lang: Locale; siteKey: string; words: Copy['contact'] }) {
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle')
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const text = (k: string) => String(f.get(k) ?? '').trim()
    if (!text('email') && !text('phone')) return setError(words.needContact)
    // Without a ticked "Verify you are human" the server can only refuse; say what to do instead.
    if (!text('cf-turnstile-response')) return setError(words.needCheck)
    setState('sending')
    setError(null)
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          kind: text('kind'),
          name: text('name'),
          email: text('email'),
          phone: text('phone'),
          message: text('message'),
          language: lang,
          turnstileToken: text('cf-turnstile-response'),
          website: text('website'),
        }),
      })
      if (res.ok) return setState('done')
      setError(res.status === 429 ? words.rateLimited : res.status === 400 ? words.invalid : res.status === 403 ? words.checkFailed : words.failed)
    } catch {
      setError(words.failed)
    }
    resetCheck()
    setState('idle')
  }

  if (state === 'done') return <p role="status" className="rounded-chip border border-mist bg-paper-2 p-4">{words.done}</p>

  return (
    <form onSubmit={submit} className="grid gap-4">
      <Script src={TURNSTILE_SCRIPT} strategy="afterInteractive" />
      <SelectField name="kind" label={words.kind} invalid={false} defaultValue="general">
        {KINDS.map((k) => (
          <option key={k} value={k}>
            {words.kinds[k]}
          </option>
        ))}
      </SelectField>
      <Field name="name" label={words.name} invalid={false} required minLength={2} maxLength={80} autoComplete="name" />
      <Field name="email" label={words.email} hint={words.contactHint} invalid={error === words.needContact} type="email" inputMode="email" autoComplete="email" maxLength={254} />
      <Field name="phone" label={words.phone} invalid={error === words.needContact} type="tel" inputMode="tel" autoComplete="tel" maxLength={20} />
      <div className="grid gap-1.5">
        <label htmlFor="f-message" className="font-semibold">{words.message}</label>
        <textarea id="f-message" name="message" required minLength={10} maxLength={2000} rows={6} aria-describedby="f-message-hint" className={`${inputClass} py-3`} />
        <p id="f-message-hint" className="text-sm text-storm">{words.childNote}</p>
      </div>
      {/* People never see this field; bots fill it in. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="f-website">Website</label>
        <input id="f-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="cf-turnstile" data-sitekey={siteKey} data-language={lang} data-theme="light" />
      {error && <p role="alert" className="rounded-chip border-2 border-ink p-3 font-semibold">{error}</p>}
      <button type="submit" disabled={state === 'sending'} className={`${primaryButton} w-full disabled:opacity-60`}>
        {state === 'sending' ? words.sending : words.send}
      </button>
    </form>
  )
}
