import type { CollectionConfig } from 'payload'

import { productsRead, productsWrite } from '@/access/products'
import {
  badgeField,
  coverField,
  descriptionField,
  faqField,
  listField,
  proofFields,
  publishedField,
  slugField,
} from '@/collections/shared-fields'
import { validateGstRate, validateHsnCode } from '@/lib/settings'

const STYLES = [
  { label: 'Straight', value: 'straight' },
  { label: 'Slanting', value: 'slanting' },
  { label: 'Straight and slanting', value: 'both' },
]

// Workbooks and kits: the card and product page in docs/05 section 7. Titles stay exactly as printed
// on the cover (not translated); the words around them are per language.
export const Products: CollectionConfig = {
  slug: 'products',
  labels: { singular: 'Workbook', plural: 'Workbooks & kits' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'published', 'updatedAt'] },
  access: { read: productsRead, create: productsWrite, update: productsWrite, delete: productsWrite },
  fields: [
    { name: 'title', type: 'text', required: true, admin: { description: 'Exactly as printed on the cover.' } },
    slugField,
    publishedField,
    descriptionField,
    coverField,
    {
      name: 'samplePages',
      label: 'Sample pages',
      type: 'upload',
      relationTo: 'media',
      hasMany: true,
      maxRows: 6,
      admin: { description: '3 to 6 pages, 4:3, 1600 × 1200 px. Straight-on, no fingers.' },
    },
    {
      type: 'row',
      fields: [
        { name: 'pages', type: 'number', min: 1, admin: { description: 'Number of pages' } },
        {
          name: 'language',
          type: 'select',
          hasMany: true,
          options: [
            { label: 'English', value: 'english' },
            { label: 'Tamil', value: 'tamil' },
            { label: 'Hindi', value: 'hindi' },
            { label: 'Maths', value: 'maths' },
          ],
        },
        { name: 'style', type: 'select', options: STYLES },
        { name: 'ageRange', label: 'Ages or grades', type: 'text', localized: true },
      ],
    },
    badgeField,
    { name: 'outOfStock', label: 'Out of stock', type: 'checkbox', defaultValue: false },
    ...proofFields,
    listField('inside', 'Inside this workbook', 6),
    listField('promises', 'Three promises beside the buy button', 3),
    { name: 'whoFor', label: "Who it's for", type: 'textarea', localized: true },
    faqField,
    {
      name: 'variants',
      label: 'Formats',
      type: 'array',
      required: true,
      minRows: 1,
      fields: [
        // Internal name for staff; visitors see the format and style in their own language.
        { name: 'label', type: 'text', required: true, admin: { description: 'For you only, e.g. "Hard copy: straight + slanting"' } },
        {
          name: 'format',
          type: 'select',
          required: true,
          options: [
            { label: 'Hard copy', value: 'hardcopy' },
            { label: 'PDF', value: 'pdf' },
          ],
        },
        { name: 'style', type: 'select', options: STYLES, admin: { description: 'Only if this format comes in a particular style.' } },
        { name: 'sku', label: 'SKU', type: 'text', required: true },
        {
          name: 'pricePaise',
          label: 'Price in India (paise)',
          type: 'number',
          required: true,
          min: 0,
          validate: (v: number | null | undefined) => (Number.isInteger(v) ? true : 'Whole paise only: ₹1,800 is 180000'),
          admin: { description: 'In paise: ₹1,800 = 180000.' },
        },
        { name: 'confirmed', label: 'Price confirmed by Maimoon', type: 'checkbox', defaultValue: false },
        // For tax invoices later (docs/05 8.4). Hidden until GST invoices are built; then show them
        // (remove `hidden`) and fill them in with her accountant.
        { name: 'hsnCode', label: 'HSN code', type: 'text', validate: validateHsnCode, admin: { hidden: true } },
        { name: 'gstRatePercent', label: 'GST rate (%)', type: 'number', min: 0, max: 100, validate: validateGstRate, admin: { hidden: true } },
      ],
    },
  ],
}
