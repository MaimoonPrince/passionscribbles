'use client'

import { useAuth, useDocumentInfo, useFormFields } from '@payloadcms/ui'
import { useState } from 'react'

import { adminCopy } from '@/content/copy/admin'
import { isLocale } from '@/lib/i18n'
import { trackingWhatsappLink } from '@/lib/whatsapp'

const w = adminCopy.invoice

const useField = (name: string) => useFormFields(([f]) => f[name]?.value) as string | null | undefined

// The invoice buttons on an order in admin (docs/05 8.3; plan R6 step 12), for Owner and Fulfilment:
// Print invoice (and labels), Send invoice on WhatsApp, Send tracking on WhatsApp. Each WhatsApp
// button ends in a plain link the founder taps, because phones block WhatsApp opened by script.
export function InvoiceActions() {
  const { id } = useDocumentInfo()
  const { user } = useAuth()
  const status = useField('status')
  const invoiceNumber = useField('invoiceNumber')
  const code = useField('code')
  const phone = useField('phone')
  const language = useField('language')
  const courier = useField('courier')
  const tracking = useField('trackingNumber')
  const hasHardCopy = useFormFields(([f]) => Object.entries(f).some(([k, v]) => /^items\.\d+\.format$/.test(k) && v?.value === 'hardcopy'))
  const [busy, setBusy] = useState(false)
  const [waUrl, setWaUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const role = (user as { role?: string } | null)?.role
  if (!id || !invoiceNumber || (role !== 'owner' && role !== 'fulfilment')) return null

  const trackingLink =
    (status === 'shipped' || status === 'delivered') && code && phone && courier && tracking
      ? trackingWhatsappLink(phone, { code, courier, tracking }, isLocale(language ?? '') ? (language as 'en' | 'ta' | 'hi') : 'en')
      : null

  async function prepare() {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch(`/api/orders/${id}/invoice-link`, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: '{}' })
      const data = (await res.json().catch(() => ({}))) as { whatsappUrl?: string; error?: string }
      if (res.ok && data.whatsappUrl) setWaUrl(data.whatsappUrl)
      else setError(adminCopy.errors[data.error ?? ''] ?? adminCopy.generic)
    } catch {
      setError(adminCopy.generic)
    }
    setBusy(false)
  }

  return (
    <div className="ps-order-actions">
      <h3>{w.title}</h3>
      <a className="btn btn--style-primary btn--size-small" href={`/en/staff/orders/${id}/print`} target="_blank" rel="noopener">
        {hasHardCopy ? w.printWithLabels : w.print}
      </a>
      {waUrl ? (
        <a className="btn btn--style-primary btn--size-small" href={waUrl} target="_blank" rel="noopener noreferrer">
          {w.openWhatsapp}
        </a>
      ) : (
        <button type="button" className="btn btn--style-secondary btn--size-small" disabled={busy} onClick={prepare}>
          {w.sendInvoice}
        </button>
      )}
      {waUrl && <p>{w.newLinkNote}</p>}
      {trackingLink && (
        <a className="btn btn--style-secondary btn--size-small" href={trackingLink} target="_blank" rel="noopener noreferrer">
          {w.sendTracking}
        </a>
      )}
      {busy && <p role="status">{adminCopy.working}</p>}
      {error && <p role="alert" className="ps-order-actions__error">{error}</p>}
    </div>
  )
}
