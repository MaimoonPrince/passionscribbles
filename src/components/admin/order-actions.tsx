'use client'

import { useAuth, useDocumentInfo, useFormFields } from '@payloadcms/ui'
import { useState, type FormEvent } from 'react'

import { adminCopy as w } from '@/content/copy/admin'
import { formatInr, rupeesToPaise } from '@/lib/money'

// The buttons on an order in admin (docs/05 8.3; plan R5 step 18). Each calls the order's action
// endpoint (src/lib/orders/actions.ts), which checks everything again on the server.
export function OrderActions() {
  const { id } = useDocumentInfo()
  const { user } = useAuth()
  const status = useFormFields(([f]) => f.status?.value) as string | undefined
  const paymentChoice = useFormFields(([f]) => f.paymentChoice?.value) as string | undefined
  const total = useFormFields(([f]) => f.totalPaise?.value) as number | undefined
  const hasHardCopy = useFormFields(([f]) => Object.entries(f).some(([k, v]) => /^items\.\d+\.format$/.test(k) && v?.value === 'hardcopy'))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const role = (user as { role?: string } | null)?.role
  if (!id || (role !== 'owner' && role !== 'fulfilment')) return null
  const show = {
    paid: status === 'pending' && paymentChoice === 'whatsapp',
    shipped: status === 'paid' && hasHardCopy,
    delivered: status === 'shipped',
    cancel: status === 'pending' && role === 'owner',
  }
  if (!Object.values(show).some(Boolean)) return null

  async function send(action: string, body: Record<string, unknown>) {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch(`/api/orders/${id}/${action}`, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      if (res.ok) return window.location.reload()
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      setError(w.errors[data.error ?? ''] ?? w.generic)
    } catch {
      setError(w.generic)
    }
    setBusy(false)
  }
  const form = (action: string, read: (f: FormData) => Record<string, unknown> | null) => (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const body = read(new FormData(e.currentTarget))
    if (body) void send(action, body)
  }
  const text = (f: FormData, k: string) => String(f.get(k) ?? '').trim()

  return (
    <div className="ps-order-actions">
      <h3>{w.title}</h3>
      {show.paid && (
        <form onSubmit={form('mark-paid-upi', (f) => {
          const amountReceivedPaise = rupeesToPaise(text(f, 'amount'))
          if (amountReceivedPaise === null) {
            setError(w.badAmount)
            return null
          }
          return { upiReference: text(f, 'upiReference'), amountReceivedPaise }
        })}>
          <label htmlFor="ps-upi">{w.upiReference}</label>
          <input id="ps-upi" name="upiReference" required autoComplete="off" />
          <label htmlFor="ps-amount">{w.amountReceived}</label>
          <input id="ps-amount" name="amount" required inputMode="decimal" autoComplete="off" />
          {typeof total === 'number' && <p>{w.total.replace('{total}', formatInr(total))}</p>}
          <button type="submit" className="btn btn--style-primary btn--size-small" disabled={busy}>{w.markPaid}</button>
        </form>
      )}
      {show.shipped && (
        <form onSubmit={form('mark-shipped', (f) => ({ courier: text(f, 'courier'), trackingNumber: text(f, 'trackingNumber') }))}>
          <label htmlFor="ps-courier">{w.courier}</label>
          <input id="ps-courier" name="courier" required />
          <label htmlFor="ps-tracking">{w.trackingNumber}</label>
          <input id="ps-tracking" name="trackingNumber" required autoComplete="off" />
          <button type="submit" className="btn btn--style-primary btn--size-small" disabled={busy}>{w.markShipped}</button>
        </form>
      )}
      {show.delivered && (
        <button type="button" className="btn btn--style-primary btn--size-small" disabled={busy} onClick={() => send('mark-delivered', {})}>{w.markDelivered}</button>
      )}
      {show.cancel && (
        <form onSubmit={form('cancel', (f) => (text(f, 'reason') ? { reason: text(f, 'reason') } : {}))}>
          <label htmlFor="ps-reason">{w.cancelReason}</label>
          <input id="ps-reason" name="reason" maxLength={200} />
          <button type="submit" className="btn btn--style-secondary btn--size-small" disabled={busy}>{w.cancel}</button>
        </form>
      )}
      {busy && <p role="status">{w.working}</p>}
      {error && <p role="alert" className="ps-order-actions__error">{error}</p>}
    </div>
  )
}
