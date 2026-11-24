import { describe, expect, it, vi } from 'vitest'

import { handleContact, type ContactDeps } from '@/lib/contact/handler'
import { turnstileFromEnv, verifyTurnstile } from '@/lib/turnstile'

// The contact form (docs/05 6.3; plan R7 step 9): checked on the server, rate-limited, behind
// Cloudflare Turnstile, saved, and the founder told without any personal details in the email.
const valid = {
  kind: 'course',
  name: 'Priya Raman',
  email: 'priya@example.com',
  phone: '',
  message: 'Is there an evening batch for Grade 4?',
  language: 'ta',
  turnstileToken: 'tok',
  website: '',
}

function deps(over: Partial<ContactDeps> = {}): ContactDeps {
  return {
    rateLimit: vi.fn(async () => ({ ok: true as const })),
    turnstile: vi.fn(async () => true),
    save: vi.fn(async () => ({ id: 7 })),
    notify: vi.fn(async () => {}),
    ...over,
  }
}
const json = async (res: Response) => ({ status: res.status, body: await res.json() })

describe('handleContact', () => {
  it('saves a valid enquiry, tells the founder, and answers ok', async () => {
    const d = deps()
    expect(await json(await handleContact(valid, '1.2.3.4', d))).toEqual({ status: 200, body: { ok: true } })
    expect(d.turnstile).toHaveBeenCalledWith('tok', '1.2.3.4')
    expect(d.save).toHaveBeenCalledWith({ kind: 'course', name: 'Priya Raman', email: 'priya@example.com', phone: null, message: 'Is there an evening batch for Grade 4?', language: 'ta' })
    expect(d.notify).toHaveBeenCalledWith(7, 'course')
  })

  it('a phone instead of an email is fine; neither is not', async () => {
    expect((await handleContact({ ...valid, email: '', phone: '+91 98765 43210' }, 'ip', deps())).status).toBe(200)
    expect(await json(await handleContact({ ...valid, email: '', phone: '' }, 'ip', deps()))).toEqual({ status: 400, body: { error: 'invalid_request' } })
  })

  it.each([
    ['no name', { name: '' }],
    ['a one-word message', { message: 'hi' }],
    ['a message too long', { message: 'x'.repeat(2001) }],
    ['a bad email', { email: 'not-an-email' }],
    ['an unknown subject', { kind: 'refund-me' }],
    ['no Turnstile token', { turnstileToken: '' }],
  ])('refuses %s', async (_n, over) => {
    const d = deps()
    expect((await handleContact({ ...valid, ...over }, 'ip', d)).status).toBe(400)
    expect(d.save).not.toHaveBeenCalled()
  })

  it('a failed Turnstile check saves nothing', async () => {
    const d = deps({ turnstile: vi.fn(async () => false) })
    expect(await json(await handleContact(valid, 'ip', d))).toEqual({ status: 403, body: { error: 'turnstile_failed' } })
    expect(d.save).not.toHaveBeenCalled()
  })

  it('without Turnstile keys the form is off: nothing is saved', async () => {
    const d = deps({ turnstile: null })
    expect(await json(await handleContact(valid, 'ip', d))).toEqual({ status: 503, body: { error: 'not_available' } })
    expect(d.save).not.toHaveBeenCalled()
  })

  it('is rate-limited before anything else', async () => {
    const d = deps({ rateLimit: vi.fn(async () => ({ ok: false as const, retryAfterSeconds: 600 })) })
    expect((await handleContact(valid, 'ip', d)).status).toBe(429)
    expect(d.turnstile).not.toHaveBeenCalled()
  })

  it('a bot that fills the hidden field is told ok, and nothing is saved', async () => {
    const d = deps()
    expect(await json(await handleContact({ ...valid, website: 'http://spam.example' }, 'ip', d))).toEqual({ status: 200, body: { ok: true } })
    expect(d.save).not.toHaveBeenCalled()
    expect(d.turnstile).not.toHaveBeenCalled()
  })

  it('a failed email to the founder never loses the enquiry', async () => {
    const d = deps({ notify: vi.fn(async () => Promise.reject(new Error('down'))) })
    expect((await handleContact(valid, 'ip', d)).status).toBe(200)
    expect(d.save).toHaveBeenCalled()
  })
})

describe('Turnstile', () => {
  it('is set up only when both keys exist', () => {
    expect(turnstileFromEnv({})).toBeNull()
    expect(turnstileFromEnv({ TURNSTILE_SITE_KEY: 'site' })).toBeNull()
    expect(turnstileFromEnv({ TURNSTILE_SITE_KEY: 'site', TURNSTILE_SECRET_KEY: 'secret' })).toEqual({ siteKey: 'site', secret: 'secret' })
  })

  it('asks Cloudflare with the secret, the token and the visitor IP, and trusts only success: true', async () => {
    const fetchFn = vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify({ success: true })))
    expect(await verifyTurnstile('secret', 'tok', '1.2.3.4', fetchFn)).toBe(true)
    const [url, init] = fetchFn.mock.calls[0]
    expect(url).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify')
    expect(init?.method).toBe('POST')
    const body = new URLSearchParams(String(init?.body))
    expect([body.get('secret'), body.get('response'), body.get('remoteip')]).toEqual(['secret', 'tok', '1.2.3.4'])
  })

  it.each([
    ['a failure answer', async () => new Response(JSON.stringify({ success: false }))],
    ['a server error', async () => new Response('oops', { status: 500 })],
    ['a network error', async () => Promise.reject(new Error('offline'))],
  ])('%s counts as failed', async (_n, fetchFn) => {
    expect(await verifyTurnstile('secret', 'tok', 'ip', fetchFn as never)).toBe(false)
  })
})
