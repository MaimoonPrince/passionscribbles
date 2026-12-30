import { APIError, type CollectionBeforeChangeHook, type CollectionConfig } from 'payload'

import { mediaRead, mediaWrite } from '@/access/media'
import { hasRole } from '@/access/users'

type Staff = Parameters<typeof hasRole>[0]

// Turning a student's picture into one of ours would open it to everyone, so only the owner may.
export const onlyOwnerMakesOurs: CollectionBeforeChangeHook = ({ data, originalDoc, operation, req }) => {
  if (operation === 'update' && originalDoc?.whose === 'student' && data.whose === 'ours' && !hasRole(req.user as Staff, 'owner'))
    throw new APIError('Only the owner can change a student’s or client’s picture to ours.', 403, null, true)
  return data
}

// Every picture is saved again as WebP, at most 1600 px on its long side. Saving it again also drops
// the hidden data a phone adds (location, date, device). The size limit is in payload.config.ts.
const webp = { format: 'webp', options: { quality: 82 } } as const

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: mediaRead,
    create: mediaWrite,
    update: mediaWrite,
    delete: mediaWrite,
  },
  hooks: { beforeChange: [onlyOwnerMakesOurs] },
  fields: [
    {
      name: 'alt',
      label: 'Short description for screen readers',
      type: 'text',
      required: true,
      admin: { description: 'What the photo shows, e.g. "Maimoon Prince at her writing desk". No children’s full names.' },
    },
    {
      name: 'whose',
      label: 'Whose picture is this?',
      type: 'select',
      required: true,
      options: [
        { value: 'ours', label: 'Ours: Maimoon’s work, a workbook cover, the logo' },
        { value: 'student', label: 'A student’s or client’s: their work, or a photo of them' },
      ],
      admin: { description: 'If a student or client made it or is in it, choose the second. It then stays private until something published uses it with a consent record.' },
    },
  ],
  upload: {
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    resizeOptions: { width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true },
    formatOptions: webp,
    // "private": no shared cache may keep a copy that outlives a withdrawn consent.
    modifyResponseHeaders: ({ headers }) => {
      headers.set('Cache-Control', 'private, max-age=3600')
      return headers
    },
    imageSizes: [{ name: 'card', width: 800, formatOptions: webp }],
  },
}
