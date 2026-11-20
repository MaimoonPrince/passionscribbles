import config from '@payload-config'
import { getPayload } from 'payload'
import { cache } from 'react'

import type { Locale } from '@/lib/i18n'

// Server-only: the Home entry for one language (falls back to English per field).
export const getHome = cache(async (lang: Locale) => {
  const payload = await getPayload({ config })
  return payload.findGlobal({ slug: 'home', overrideAccess: true, depth: 1, locale: lang })
})
