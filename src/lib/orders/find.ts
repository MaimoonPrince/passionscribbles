import { z } from 'zod'

import type { Mailer } from '@/lib/email'
import type { Locale } from '@/lib/i18n'
import { customerOrderLinks } from '@/lib/orders/emails'
import { tooManyResponse, type LimitResult } from '@/lib/rate-limit'

// "Find my order" (docs/02 section 7; plan R5 step 21). Order links can't be re-sent as they were (only
// their hash is kept), so each order gets a fresh link and the old one stops working. The reply is the
// same whether or not the email has orders, and the work happens after the reply, so neither the
// words nor the timing tell anyone whether an email has ordered here.

export type FindDeps = {
  rateLimitIp: () => Promise<LimitResult>
  rateLimitEmail: (email: string) => Promise<LimitResult>
  sendLinks: (email: string, language: Locale) => void // scheduled to run after the reply
}

const FindRequest = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  language: z.enum(['en', 'ta', 'hi']),
})

export async function handleFindOrders(body: unknown, deps: FindDeps): Promise<Response> {
  const byIp = await deps.rateLimitIp()
  if (!byIp.ok) return tooManyResponse(byIp.retryAfterSeconds)

  const parsed = FindRequest.safeParse(body)
  if (!parsed.success) return Response.json({ error: 'invalid_request' }, { status: 400, headers: { 'cache-control': 'no-store' } })
  const { email, language } = parsed.data

  const byEmail = await deps.rateLimitEmail(email)
  if (!byEmail.ok) return tooManyResponse(byEmail.retryAfterSeconds)

  deps.sendLinks(email, language)
  return Response.json({ ok: true }, { headers: { 'cache-control': 'no-store' } })
}

export type LinkDeps = {
  ordersFor: (email: string) => Promise<{ id: number | string; code: string; language: Locale }[]>
  rotateToken: (orderId: number | string) => Promise<string> // a new private link token; the old one stops working
  mailer: Mailer
  siteUrl: string
  log: (message: string) => void
}

export async function sendOrderLinks(email: string, language: Locale, d: LinkDeps): Promise<void> {
  const orders = await d.ordersFor(email)
  if (!orders.length) return // nothing sent, and nothing in the reply said otherwise
  const links = []
  for (const o of orders) links.push({ code: o.code, link: `${d.siteUrl}/${o.language}/order/${await d.rotateToken(o.id)}` })
  try {
    await d.mailer(customerOrderLinks(email, language, links))
  } catch {
    d.log(`[email] order links failed for ${links.map((l) => l.code).join(', ')}`)
  }
}
