import type { CollectionConfig } from 'payload'

import { productsWrite, publishedOrStaff } from '@/access/products'
import { publishedField } from '@/collections/shared-fields'

// The policy pages and the sister brands' one sentence (docs/05 6.3; docs/06 step 11; plan R7).
// Each page has a fixed address, so a typo can't create a page nobody links to.
export const PAGE_SLUGS = ['shipping', 'refunds', 'privacy', 'terms', 'mp-tutoring-academy', 'modern-kannamma'] as const
export type PageSlug = (typeof PAGE_SLUGS)[number]
export const POLICY_SLUGS = ['shipping', 'refunds', 'privacy', 'terms'] as const satisfies readonly PageSlug[]

const LABELS: Record<PageSlug, string> = {
  shipping: 'Shipping policy',
  refunds: 'Refund policy',
  privacy: 'Privacy policy',
  terms: 'Terms',
  'mp-tutoring-academy': 'MP Tutoring Academy (coming soon)',
  'modern-kannamma': 'Modern Kannamma (coming soon)',
}
const isBrand = (data: { slug?: string } | undefined) => data?.slug === 'mp-tutoring-academy' || data?.slug === 'modern-kannamma'

export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'Page', plural: 'Pages' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'slug', 'published', 'updatedAt'] },
  access: { read: publishedOrStaff, create: productsWrite, update: productsWrite, delete: productsWrite },
  fields: [
    {
      name: 'slug',
      label: 'Which page',
      type: 'select',
      required: true,
      unique: true,
      index: true,
      options: PAGE_SLUGS.map((value) => ({ value, label: LABELS[value] })),
      admin: { position: 'sidebar' },
    },
    publishedField,
    { name: 'title', type: 'text', required: true, localized: true },
    {
      name: 'body',
      label: 'Text',
      type: 'richText',
      localized: true,
      admin: {
        condition: (data) => !isBrand(data),
        description: 'The policy in plain words. Have it checked before launch; never paste bank or UPI details here.',
      },
    },
    {
      name: 'sentence',
      label: 'One sentence about the brand',
      type: 'text',
      localized: true,
      admin: { condition: (data) => isBrand(data), description: 'Shown on its coming-soon page.' },
    },
    {
      type: 'row',
      fields: [
        { name: 'version', type: 'text', admin: { description: 'e.g. 1.0. Raise it when the meaning changes.', condition: (data) => !isBrand(data) } },
        { name: 'updatedOn', label: 'Updated on', type: 'date', admin: { condition: (data) => !isBrand(data) } },
      ],
    },
  ],
}
