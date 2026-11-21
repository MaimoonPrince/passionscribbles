import { describe, expect, it } from 'vitest'

import { clientIp, hashIp, limit, tooManyResponse, type CounterStore } from '@/lib/rate-limit'

// The same counting rule as the database upsert, kept in memory.
function memoryStore() {
  const rows = new Map<string, number>()
  const store: CounterStore = {
    async increment(key) {
      const n = (rows.get(key) ?? 0) + 1
      rows.set(key, n)
      return n
    },
  }
  return { store, rows }
}

const secret = 'test-secret-not-real'
const t0 = new Date('2026-11-21T10:00:00Z').getTime() // a window boundary for 60 s and 600 s windows
const rule = (overrides: Partial<Parameters<typeof limit>[1]> = {}) => ({
  name: 'checkout',
  subject: '203.0.113.7',
  max: 3,
  windowSeconds: 600,
  secret,
  now: () => t0,
  ...overrides,
})

describe('limit(): a fixed-window counter per route and visitor', () => {
  it('allows up to max requests in a window and refuses the next one', async () => {
    const { store } = memoryStore()
    const results = []
    for (let i = 0; i < 4; i++) results.push((await limit(store, rule())).ok)
    expect(results).toEqual([true, true, true, false])
  })

  it('says how long to wait when refused', async () => {
    const { store } = memoryStore()
    for (let i = 0; i < 3; i++) await limit(store, rule())
    expect(await limit(store, rule({ now: () => t0 + 120_000 }))).toEqual({ ok: false, retryAfterSeconds: 480 })
  })

  it('starts again in the next window', async () => {
    const { store } = memoryStore()
    for (let i = 0; i < 4; i++) await limit(store, rule())
    expect((await limit(store, rule({ now: () => t0 + 600_000 }))).ok).toBe(true)
  })

  it('counts each visitor and each route separately', async () => {
    const { store } = memoryStore()
    for (let i = 0; i < 3; i++) await limit(store, rule())
    expect((await limit(store, rule({ subject: '203.0.113.8' }))).ok).toBe(true)
    expect((await limit(store, rule({ name: 'verify' }))).ok).toBe(true)
    expect((await limit(store, rule())).ok).toBe(false)
  })

  it.each(['203.0.113.7', '2001:db8::1', 'parent@example.com'])('never stores the raw subject (%s)', async (subject) => {
    const { store, rows } = memoryStore()
    await limit(store, rule({ subject }))
    const [key] = [...rows.keys()]
    expect(key).not.toContain(subject)
    expect(key.startsWith('checkout:')).toBe(true)
  })

  it('refuses to run without a secret (an unkeyed hash of an IP could be reversed)', async () => {
    const { store } = memoryStore()
    await expect(limit(store, rule({ secret: '' }))).rejects.toThrow(/secret/)
  })
})

describe('tooManyResponse', () => {
  it('answers 429 with Retry-After and nothing else', async () => {
    const res = tooManyResponse(42)
    expect(res.status).toBe(429)
    expect(res.headers.get('retry-after')).toBe('42')
    expect(await res.json()).toEqual({ error: 'rate_limited' })
  })
})

describe('hashIp', () => {
  it('is the same for the same IP and secret, and different with another secret', () => {
    expect(hashIp('203.0.113.7', secret)).toBe(hashIp('203.0.113.7', secret))
    expect(hashIp('203.0.113.7', secret)).not.toBe(hashIp('203.0.113.7', 'other-secret'))
    expect(hashIp('203.0.113.7', secret)).toMatch(/^[0-9a-f]{32}$/)
  })
})

describe('clientIp', () => {
  const h = (init: Record<string, string>) => new Headers(init)

  it('uses x-real-ip first (set by the host, not the visitor)', () => {
    expect(clientIp(h({ 'x-real-ip': '203.0.113.7', 'x-forwarded-for': '198.51.100.1' }))).toBe('203.0.113.7')
  })

  it('otherwise the first x-forwarded-for entry, trimmed', () => {
    expect(clientIp(h({ 'x-forwarded-for': ' 198.51.100.1 , 10.0.0.1' }))).toBe('198.51.100.1')
  })

  it('falls back to "unknown" when neither header is present', () => {
    expect(clientIp(h({}))).toBe('unknown')
  })

  it('caps an absurdly long header', () => {
    expect(clientIp(h({ 'x-real-ip': 'x'.repeat(500) })).length).toBeLessThanOrEqual(64)
  })
})
