import config from '@/payload.config'
import { getPayload, type Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { dbCounterStore, pruneCounters } from '@/lib/rate-limit'

// Runs in CI only, on the throwaway Postgres (never the shared real database).
let payload: Payload

describe('rate limit counters in Postgres', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })

  it('counts 20 parallel hits on one key as exactly 20 (the upsert is atomic)', async () => {
    const store = dbCounterStore(payload)
    const key = `int-test:${Date.now()}:${Math.random()}`
    const expiresAt = new Date(Date.now() + 60_000)
    const counts = await Promise.all(Array.from({ length: 20 }, () => store.increment(key, expiresAt)))
    expect([...counts].sort((a, b) => a - b)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1))
  })

  it('the reconcile job clears counters whose window has ended, and keeps the rest', async () => {
    const store = dbCounterStore(payload)
    const old = `int-old:${Date.now()}`
    const live = `int-live:${Date.now()}`
    await store.increment(old, new Date(Date.now() - 60_000))
    await store.increment(live, new Date(Date.now() + 60_000))
    expect(await pruneCounters(payload, new Date())).toBeGreaterThanOrEqual(1)
    expect(await store.increment(old, new Date(Date.now() + 60_000))).toBe(1) // gone, so it starts again
    expect(await store.increment(live, new Date(Date.now() + 60_000))).toBe(2) // kept
  })
})
