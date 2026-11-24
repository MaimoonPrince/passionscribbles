import { z } from 'zod'

import { ENQUIRY_KINDS } from '@/collections/Enquiries'
import { tooManyResponse, type LimitResult } from '@/lib/rate-limit'

// POST /api/contact (docs/05 6.3; plan R7 step 9). In order: the rate limit, a hidden field only
// bots fill, the input (zod), Cloudflare Turnstile, then the enquiry is saved and the founder told.
// Without Turnstile keys the form is off and nothing is saved. Personal details never reach a log.

export type ContactDeps = {
  rateLimit: () => Promise<LimitResult>
  turnstile: ((token: string, ip: string) => Promise<boolean>) | null // null until the keys are set
  save: (enquiry: Enquiry) => Promise<{ id: number | string }>
  notify: (id: number | string, kind: Enquiry['kind']) => Promise<void> // the founder's alert, no personal details
}

const phone = z.string().trim().max(20).regex(/^\+?[\d\s()-]{8,20}$/)

const ContactRequest = z
  .object({
    kind: z.enum(ENQUIRY_KINDS),
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().toLowerCase().pipe(z.email().max(254)).or(z.literal('')),
    phone: phone.or(z.literal('')),
    message: z.string().trim().min(10).max(2000),
    language: z.enum(['en', 'ta', 'hi']),
    turnstileToken: z.string().min(1).max(4096),
    website: z.string().max(200).optional(), // the hidden trap field
  })
  .refine((r) => r.email || r.phone)

type Enquiry = { kind: (typeof ENQUIRY_KINDS)[number]; name: string; email: string | null; phone: string | null; message: string; language: 'en' | 'ta' | 'hi' }

const reply = (status: number, body: unknown) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

export async function handleContact(body: unknown, ip: string, d: ContactDeps): Promise<Response> {
  const allowed = await d.rateLimit()
  if (!allowed.ok) return tooManyResponse(allowed.retryAfterSeconds)

  // A bot filled the field people never see: answer as if it worked, keep nothing.
  if (body && typeof body === 'object' && typeof (body as { website?: unknown }).website === 'string' && (body as { website: string }).website.trim()) {
    return reply(200, { ok: true })
  }
  const parsed = ContactRequest.safeParse(body)
  if (!parsed.success) return reply(400, { error: 'invalid_request' })
  if (!d.turnstile) return reply(503, { error: 'not_available' })
  if (!(await d.turnstile(parsed.data.turnstileToken, ip))) return reply(403, { error: 'turnstile_failed' })

  const r = parsed.data
  const saved = await d.save({ kind: r.kind, name: r.name, email: r.email || null, phone: r.phone || null, message: r.message, language: r.language })
  await d.notify(saved.id, r.kind).catch(() => console.warn('[email] enquiry alert failed'))
  return reply(200, { ok: true })
}
