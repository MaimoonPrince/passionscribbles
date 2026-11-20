import type { Field } from 'payload'

import { slugify } from '@/lib/slug'

// Fields shared by Workbooks and Courses (docs/05 section 7). Help text follows docs/06.

export const publishedField: Field = {
  name: 'published',
  type: 'checkbox',
  defaultValue: false,
  admin: { position: 'sidebar', description: 'Visitors see this only when ticked. Staff always see it.' },
}

export const slugField: Field = {
  name: 'slug',
  type: 'text',
  required: true,
  unique: true,
  index: true,
  admin: { position: 'sidebar', description: 'Web address. Filled from the title if left empty.' },
  hooks: {
    beforeValidate: [({ value, data }) => (value ? slugify(String(value)) : slugify(String(data?.title ?? '')))],
  },
}

export const badgeField: Field = {
  name: 'badge',
  type: 'select',
  defaultValue: 'none',
  options: [
    { label: 'None', value: 'none' },
    { label: 'Best seller', value: 'best-seller' },
    { label: 'New', value: 'new' },
    { label: 'PDF', value: 'pdf' },
  ],
  admin: { description: 'At most one badge on the card. "Best seller" only if it really is.' },
}

// Proof row (section 7.2 item 5): only real numbers. Empty hides the item; nothing takes its place.
export const proofFields: Field[] = [
  {
    name: 'ratingPercent',
    label: 'Rating (%)',
    type: 'number',
    min: 0,
    max: 100,
    admin: { description: 'Leave empty unless you have a real rating. Never round up or guess.' },
  },
  {
    name: 'studentCount',
    label: 'Students so far',
    type: 'number',
    min: 0,
    validate: (v: number | null | undefined) => (v == null || Number.isInteger(v) ? true : 'A whole number'),
    admin: { description: 'Leave empty unless you have a real count.' },
  },
]

export const coverField: Field = {
  name: 'cover',
  type: 'upload',
  relationTo: 'media',
  admin: { description: '4:3 (wide), 1600 × 1200 px. Photograph the real book flat, in daylight. Until then a placeholder shows.' },
}

export const listField = (name: string, label: string, max?: number): Field => ({
  name,
  label,
  type: 'array',
  maxRows: max,
  fields: [{ name: 'text', type: 'text', required: true, localized: true }],
})

export const faqField: Field = {
  name: 'faq',
  label: 'Questions and answers',
  type: 'array',
  fields: [
    { name: 'question', type: 'text', required: true, localized: true },
    { name: 'answer', type: 'textarea', required: true, localized: true },
  ],
}

export const descriptionField: Field = {
  name: 'description',
  label: 'One sentence for the card',
  type: 'textarea',
  localized: true,
  maxLength: 220,
  admin: { description: 'About 20 words: what it does for the child (founder form Q16 / Q29).' },
}
