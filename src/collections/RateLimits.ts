import type { CollectionConfig } from 'payload'

import { noOne } from '@/access/orders'

// Request counters for the rate limiter (plan R5 data change 4; src/lib/rate-limit.ts in step 7).
// `key` is "<route>:<HMAC of the visitor's IP>:<window>", never a raw IP. Old rows are deleted by
// the reconcile job. Server code only.
export const RateLimits: CollectionConfig = {
  slug: 'rate-limits',
  admin: { hidden: true },
  access: { read: noOne, create: noOne, update: noOne, delete: noOne },
  fields: [
    { name: 'key', type: 'text', required: true, unique: true, index: true },
    { name: 'count', type: 'number', required: true, defaultValue: 0, min: 0 },
    { name: 'expiresAt', type: 'date', required: true, index: true },
  ],
}
