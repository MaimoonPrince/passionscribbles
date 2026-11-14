import config from '@payload-config'
import { getPayload } from 'payload'
import { cache } from 'react'

import { toPublicSettings, type PublicSettings } from '@/lib/settings'

// Server-only: reads Settings with full access, then keeps only the public fields.
// Visitors can't read the Settings API directly (src/access/settings.ts).
export const getPublicSettings = cache(async (): Promise<PublicSettings> => {
  const payload = await getPayload({ config })
  const doc = await payload.findGlobal({ slug: 'settings', overrideAccess: true, depth: 0 })
  return toPublicSettings(doc)
})
