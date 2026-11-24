import type { CollectionConfig } from 'payload'

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'alt',
      label: 'Short description for screen readers',
      type: 'text',
      required: true,
      admin: { description: 'What the photo shows, e.g. "Maimoon Prince at her writing desk". No children’s full names.' },
    },
  ],
  upload: true,
}
