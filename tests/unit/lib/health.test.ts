import { describe, expect, it } from 'vitest'

import { healthResponse } from '@/lib/health'

describe('health check', () => {
  it('answers 200 ok when the database responds', async () => {
    const res = await healthResponse(async () => 1)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
    expect(res.headers.get('cache-control')).toBe('no-store')
  })

  it('answers 503 without leaking the error when the database is down', async () => {
    const res = await healthResponse(async () => {
      throw new Error('password authentication failed for user postgres')
    })
    expect(res.status).toBe(503)
    expect(await res.json()).toEqual({ ok: false })
  })
})
