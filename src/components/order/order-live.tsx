'use client'

import { useEffect, useState, type ComponentProps } from 'react'

import { OrderView } from '@/components/order/order-view'
import { primaryButton } from '@/components/ui/button-styles'
import type { PublicOrder } from '@/lib/orders/status'
import { payWithRazorpay } from '@/lib/payments/checkout-js'

type Props = Omit<ComponentProps<typeof OrderView>, 'order' | 'action'> & {
  token: string
  initial: PublicOrder
  onlineAvailable: boolean
  confirm?: boolean // opened with ?confirm=1, right after Razorpay reported a payment
  pollMs?: number
  maxPolls?: number
}
type Phase = 'idle' | 'confirming' | 'slow' | 'paying'

const post = (url: string, body: unknown) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })

// The order page's live part: "Confirming your payment…" (asks the server every few seconds, which asks
// Razorpay) and "Pay now" for an online order still waiting for its payment.
export function OrderLive({ token, initial, onlineAvailable, confirm = false, pollMs = 3000, maxPolls = 10, ...view }: Props) {
  const [order, setOrder] = useState(initial)
  const [phase, setPhase] = useState<Phase>(confirm && initial.status === 'pending' ? 'confirming' : 'idle')
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (phase !== 'confirming') return
    let stopped = false
    let polls = 0
    let timer: ReturnType<typeof setTimeout>
    async function check() {
      polls++
      const res = await post('/api/orders/status', { token }).catch(() => null)
      if (stopped) return
      if (res?.ok) {
        const next = (await res.json()) as PublicOrder
        setOrder(next)
        if (next.status !== 'pending') return setPhase('idle')
      }
      if (polls >= maxPolls) return setPhase('slow')
      timer = setTimeout(check, pollMs)
    }
    timer = setTimeout(check, 0)
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [phase, token, pollMs, maxPolls])

  async function payNow() {
    setPhase('paying')
    setFailed(false)
    try {
      const res = await post('/api/orders/status', { token, pay: true })
      const next = (await res.json()) as PublicOrder
      if (!res.ok) throw new Error('status')
      setOrder(next)
      if (next.status !== 'pending') return setPhase('idle')
      if (!next.payment) throw new Error('no payment')
      const result = await payWithRazorpay({ ...next.payment, code: next.code })
      if (result.kind === 'dismissed') return setPhase('idle')
      await post('/api/payments/razorpay/verify', result.response).catch(() => null)
      setPhase('confirming')
    } catch {
      setFailed(true)
      setPhase('idle')
    }
  }

  const { words } = view
  const canPay = onlineAvailable && order.status === 'pending' && order.paymentChoice === 'online'
  const action =
    canPay || phase !== 'idle' ? (
      <div className="grid gap-2">
        {phase === 'confirming' && <p role="status" className="font-semibold">{words.confirming}</p>}
        {phase === 'slow' && <p role="status" className="text-storm">{words.slow}</p>}
        {canPay && phase !== 'confirming' && (
          <button type="button" onClick={payNow} disabled={phase === 'paying'} className={`${primaryButton} w-full disabled:opacity-60`}>
            {words.payNow}
          </button>
        )}
        {failed && <p role="alert" className="rounded-chip border-2 border-ink p-3 font-semibold">{words.payFailed}</p>}
      </div>
    ) : null

  return <OrderView {...view} order={order} action={action} />
}
