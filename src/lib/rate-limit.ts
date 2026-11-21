import { createHmac } from 'node:crypto'
import type { Payload } from 'payload'

// Rate limits for checkout, verify, order lookup and the like (AGENTS.md security rules; plan R5 step 7).
// A fixed window per route and visitor, counted in our own Postgres (serverless functions share no
// memory). The visitor is stored only as a keyed hash, never as a raw IP or email.

export type CounterStore = {
  // Adds one to the counter for `key` and returns the new count, atomically.
  increment(key: string, expiresAt: Date): Promise<number>
}

type Rule = {
  name: string // the route, e.g. "checkout"
  subject: string // who is counted: an IP, or an email for the order lookup
  max: number
  windowSeconds: number
  secret: string
  now?: () => number
}
export type LimitResult = { ok: true } | { ok: false; retryAfterSeconds: number }

export function hashIp(subject: string, secret: string): string {
  return createHmac('sha256', secret).update(subject).digest('hex').slice(0, 32)
}

export async function limit(store: CounterStore, rule: Rule): Promise<LimitResult> {
  if (!rule.secret) throw new Error('Rate limit needs a secret')
  const windowMs = rule.windowSeconds * 1000
  const now = (rule.now ?? Date.now)()
  const window = Math.floor(now / windowMs)
  const endsAt = (window + 1) * windowMs

  const count = await store.increment(`${rule.name}:${hashIp(rule.subject, rule.secret)}:${window}`, new Date(endsAt))
  return count <= rule.max ? { ok: true } : { ok: false, retryAfterSeconds: Math.ceil((endsAt - now) / 1000) }
}

export const tooManyResponse = (retryAfterSeconds: number): Response =>
  Response.json({ error: 'rate_limited' }, { status: 429, headers: { 'retry-after': String(retryAfterSeconds), 'cache-control': 'no-store' } })

// The visitor's IP as the host reports it. On Vercel, x-real-ip is set by the platform.
export function clientIp(headers: Headers): string {
  const ip = headers.get('x-real-ip') ?? headers.get('x-forwarded-for')?.split(',')[0]
  return ip?.trim().slice(0, 64) || 'unknown'
}

// The real store: one atomic upsert on the rate_limits table (src/collections/RateLimits.ts).
export function dbCounterStore(payload: Payload): CounterStore {
  return {
    async increment(key, expiresAt) {
      const { sql } = await import('@payloadcms/db-postgres')
      const db = payload.db as unknown as { drizzle: { execute: (q: unknown) => Promise<{ rows: { count: string | number }[] }> } }
      const { rows } = await db.drizzle.execute(sql`
        INSERT INTO "rate_limits" ("key", "count", "expires_at") VALUES (${key}, 1, ${expiresAt.toISOString()})
        ON CONFLICT ("key") DO UPDATE SET "count" = "rate_limits"."count" + 1, "updated_at" = now()
        RETURNING "count"`)
      return Number(rows[0].count)
    },
  }
}

// Deletes counters whose window has ended (run by the reconcile job). Returns how many went.
export async function pruneCounters(payload: Payload, before: Date): Promise<number> {
  const { sql } = await import('@payloadcms/db-postgres')
  const db = payload.db as unknown as { drizzle: { execute: (q: unknown) => Promise<{ rowCount?: number | null }> } }
  const res = await db.drizzle.execute(sql`DELETE FROM "rate_limits" WHERE "expires_at" < ${before.toISOString()}`)
  return res.rowCount ?? 0
}
