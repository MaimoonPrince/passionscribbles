import type { CollectionConfig } from 'payload'

import { productsWrite, publishedOrStaff } from '@/access/products'
import { publishedField, slugField } from '@/collections/shared-fields'

// Blog posts (docs/05 6.3; plan R7). Visitors see published posts only; the owner and editors write them.
export const Posts: CollectionConfig = {
  slug: 'posts',
  labels: { singular: 'Blog post', plural: 'Blog' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'published', 'publishedAt'] },
  defaultSort: '-publishedAt',
  access: { read: publishedOrStaff, create: productsWrite, update: productsWrite, delete: productsWrite },
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    slugField,
    publishedField,
    {
      name: 'publishedAt',
      label: 'Date shown',
      type: 'date',
      required: true,
      defaultValue: () => new Date().toISOString(),
      admin: { position: 'sidebar' },
    },
    { name: 'excerpt', label: 'One or two sentences for the blog list', type: 'textarea', localized: true },
    {
      name: 'cover',
      type: 'upload',
      relationTo: 'media',
      admin: { description: '16:9 (wide), 1600 × 900 px. Real photos only; write a short description for screen readers.' },
    },
    { name: 'body', label: 'Post', type: 'richText', localized: true },
  ],
}
