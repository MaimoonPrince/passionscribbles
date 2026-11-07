import type { CollectionConfig } from 'payload'

import { productsRead, productsWrite } from '@/access/products'
import { slugify } from '@/lib/slug'

// Phase 1: just enough of a product to prove database → page → checkout price.
// The full model (brands, languages, images, region prices, PDFs) comes in phase 2.
export const Products: CollectionConfig = {
  slug: 'products',
  labels: { singular: 'Workbook', plural: 'Workbooks & kits' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'slug', 'updatedAt'] },
  access: {
    read: productsRead,
    create: productsWrite,
    update: productsWrite,
    delete: productsWrite,
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { description: 'Web address, e.g. english-handwriting-workbook. Filled from the title if left empty.' },
      hooks: {
        beforeValidate: [({ value, data }) => (value ? slugify(String(value)) : slugify(String(data?.title ?? '')))],
      },
    },
    {
      name: 'variants',
      label: 'Formats',
      type: 'array',
      required: true,
      minRows: 1,
      fields: [
        { name: 'label', type: 'text', required: true, admin: { description: 'e.g. "Hard copy: straight + slanting"' } },
        {
          name: 'format',
          type: 'select',
          required: true,
          options: [
            { label: 'Hard copy', value: 'hardcopy' },
            { label: 'PDF', value: 'pdf' },
          ],
        },
        { name: 'sku', label: 'SKU', type: 'text', required: true },
        {
          name: 'pricePaise',
          label: 'Price in India (paise)',
          type: 'number',
          required: true,
          min: 0,
          validate: (v: number | null | undefined) =>
            Number.isInteger(v) ? true : 'Whole paise only: ₹1,800 is 180000',
          admin: { description: 'In paise: ₹1,800 = 180000. (A rupee field replaces this in phase 2.)' },
        },
        {
          name: 'confirmed',
          label: 'Price confirmed by Maimoon',
          type: 'checkbox',
          defaultValue: false,
        },
      ],
    },
  ],
}
