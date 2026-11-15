import config from '@payload-config'
import { getPayload } from 'payload'
import { cache } from 'react'

import { parseRecording, type Recording } from '@/lib/handwriting'

// Server-only: the founder's recording from admin, if a valid one has been saved.
// (The placeholder recording is used when this returns null; wired in once it exists.)
export const getSavedRecording = cache(async (): Promise<Recording | null> => {
  const payload = await getPayload({ config })
  const doc = await payload.findGlobal({ slug: 'handwriting', overrideAccess: true, depth: 0 })
  const parsed = parseRecording(doc.recording)
  return parsed.ok ? parsed.recording : null
})
