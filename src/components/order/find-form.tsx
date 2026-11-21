'use client'

import { useState, type FormEvent } from 'react'

import { Field } from '@/components/checkout/field'
import { primaryButton } from '@/components/ui/button-styles'
import type { Copy } from '@/content/copy'
import type { Locale } from '@/lib/i18n'

// "Find my order" (plan R5 step 21). The answer is the same whether or not the email has orders.
export function FindForm({ lang, words }: { lang: Locale; words: Copy['find'] }) {
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle')
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const email = String(new FormData(e.currentTarget).get('email') ?? '')
    setState('sending')
    setError(null)
    try {
      const res = await fetch('/api/orders/find', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, language: lang }) })
      if (res.ok) return setState('done')
      setError(res.status === 429 ? words.rateLimited : res.status === 400 ? words.invalid : words.error)
    } catch {
      setError(words.error)
    }
    setState('idle')
  }

  if (state === 'done') return <p role="status" className="rounded-chip border border-mist bg-paper-2 p-4">{words.done}</p>

  return (
    <form onSubmit={submit} className="grid gap-4">
      <Field name="email" label={words.email} invalid={error === words.invalid} required type="email" inputMode="email" autoComplete="email" maxLength={254} />
      {error && <p role="alert" className="rounded-chip border-2 border-ink p-3 font-semibold">{error}</p>}
      <button type="submit" disabled={state === 'sending'} className={`${primaryButton} w-full disabled:opacity-60`}>
        {state === 'sending' ? words.sending : words.submit}
      </button>
    </form>
  )
}
