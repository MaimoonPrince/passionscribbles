import { describe, expect, it, vi } from 'vitest'

import { resendMailer } from '@/lib/email'

const email = { to: 'priya@example.com', subject: 'Your order PS-1042', text: 'Thank you' }

// Resend's REST API through fetch (no SDK). Never a real email from the AI: tests use a fake fetch.
describe('resendMailer', () => {
  it('skips sending, and logs only the subject, while the key or sender is not set', async () => {
    const fetchFn = vi.fn()
    const log = vi.fn()
    await resendMailer({}, fetchFn, log)(email)
    await resendMailer({ RESEND_API_KEY: 're_test' }, fetchFn, log)(email)
    expect(fetchFn).not.toHaveBeenCalled()
    expect(log).toHaveBeenCalledWith('[email] not configured, skipped: Your order PS-1042')
    expect(JSON.stringify(log.mock.calls)).not.toContain('priya@example.com')
  })

  it('sends through Resend with the API key, the sender and the message', async () => {
    const fetchFn = vi.fn(async () => new Response('{"id":"e1"}'))
    await resendMailer({ RESEND_API_KEY: 're_test_key', EMAIL_FROM: 'Passion Scribbles <orders@example.com>' }, fetchFn, vi.fn())(email)
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://api.resend.com/emails')
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer re_test_key')
    expect(JSON.parse(String(init.body))).toEqual({ from: 'Passion Scribbles <orders@example.com>', to: ['priya@example.com'], subject: 'Your order PS-1042', text: 'Thank you' })
  })

  it('throws on a refusal, without the key or the address in the message', async () => {
    const send = resendMailer({ RESEND_API_KEY: 're_test_key', EMAIL_FROM: 'a@example.com' }, vi.fn(async () => new Response('{}', { status: 422 })), vi.fn())
    const err = (await send(email).catch((e: Error) => e)) as Error
    expect(err.message).toBe('email send failed (422)')
  })
})
