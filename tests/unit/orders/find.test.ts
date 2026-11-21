import { describe, expect, it, vi } from 'vitest'

import type { Email } from '@/lib/email'
import { handleFindOrders, sendOrderLinks, type FindDeps, type LinkDeps } from '@/lib/orders/find'

function findDeps(overrides: Partial<FindDeps> = {}) {
  const d: FindDeps = {
    rateLimitIp: vi.fn(async () => ({ ok: true as const })),
    rateLimitEmail: vi.fn(async () => ({ ok: true as const })),
    sendLinks: vi.fn(),
    ...overrides,
  }
  return d
}
const json = async (res: Response) => ({ status: res.status, body: await res.json() })

describe('POST /api/orders/find', () => {
  it('gives the same reply whatever the email, and sends the links later (so timing reveals nothing)', async () => {
    const d = findDeps()
    const res = await json(await handleFindOrders({ email: '  Priya@Example.COM ', language: 'ta' }, d))
    expect(res).toEqual({ status: 200, body: { ok: true } })
    expect(d.sendLinks).toHaveBeenCalledWith('priya@example.com', 'ta')
    expect(d.rateLimitEmail).toHaveBeenCalledWith('priya@example.com')
  })

  it('answers 429 once one visitor has asked too often, before reading the email', async () => {
    const d = findDeps({ rateLimitIp: vi.fn(async () => ({ ok: false as const, retryAfterSeconds: 3600 })) })
    expect((await handleFindOrders({ email: 'a@example.com', language: 'en' }, d)).status).toBe(429)
    expect(d.sendLinks).not.toHaveBeenCalled()
  })

  it('answers 429 once one email has been asked for too often (so nobody can flood an inbox)', async () => {
    const d = findDeps({ rateLimitEmail: vi.fn(async () => ({ ok: false as const, retryAfterSeconds: 3600 })) })
    expect((await handleFindOrders({ email: 'a@example.com', language: 'en' }, d)).status).toBe(429)
    expect(d.sendLinks).not.toHaveBeenCalled()
  })

  it.each([{}, { email: 'not-an-email', language: 'en' }, { email: 'a@example.com', language: 'fr' }, 'hello'])('refuses a malformed request (%o)', async (body) => {
    const d = findDeps()
    expect(await json(await handleFindOrders(body, d))).toEqual({ status: 400, body: { error: 'invalid_request' } })
  })
})

function linkDeps(orders: { id: number; code: string; language: 'en' | 'ta' | 'hi' }[]) {
  const sent: Email[] = []
  let n = 0
  const d: LinkDeps = {
    ordersFor: vi.fn(async () => orders),
    rotateToken: vi.fn(async () => `tok_new_${++n}`),
    mailer: vi.fn(async (e: Email) => {
      sent.push(e)
    }),
    siteUrl: 'https://passionscribbles.com',
    log: vi.fn(),
  }
  return { d, sent }
}

describe('sendOrderLinks (runs after the reply)', () => {
  it('gives each order a fresh link (the old one stops working) and emails them all in one message', async () => {
    const { d, sent } = linkDeps([
      { id: 42, code: 'PS-1042', language: 'ta' },
      { id: 7, code: 'PS-1007', language: 'en' },
    ])
    await sendOrderLinks('priya@example.com', 'en', d)
    expect(d.rotateToken).toHaveBeenCalledTimes(2)
    expect(sent).toHaveLength(1)
    expect(sent[0].to).toBe('priya@example.com')
    expect(sent[0].text).toContain('PS-1042: https://passionscribbles.com/ta/order/tok_new_1')
    expect(sent[0].text).toContain('PS-1007: https://passionscribbles.com/en/order/tok_new_2')
  })

  it('sends nothing at all for an email with no orders', async () => {
    const { d, sent } = linkDeps([])
    await sendOrderLinks('nobody@example.com', 'en', d)
    expect(sent).toEqual([])
    expect(d.rotateToken).not.toHaveBeenCalled()
  })

  it('a failed email is logged without the address', async () => {
    const { d } = linkDeps([{ id: 42, code: 'PS-1042', language: 'en' }])
    vi.mocked(d.mailer).mockRejectedValueOnce(new Error('email send failed (500)'))
    await expect(sendOrderLinks('priya@example.com', 'en', d)).resolves.toBeUndefined()
    expect(JSON.stringify(vi.mocked(d.log).mock.calls)).not.toContain('priya@example.com')
  })
})
