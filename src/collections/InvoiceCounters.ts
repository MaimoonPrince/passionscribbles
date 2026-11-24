import type { CollectionConfig } from 'payload'

import { noOne } from '@/access/orders'

// The invoice number counter (docs/05 8.4; plan R6 step 2): one row per financial year ("26-27"),
// holding the last number given out. The paid transaction takes the next number with one upsert, so
// the row lock orders racing payments and a rolled-back payment gives its number back. Server code only.
export const InvoiceCounters: CollectionConfig = {
  slug: 'invoice-counters',
  admin: { hidden: true },
  access: { read: noOne, create: noOne, update: noOne, delete: noOne },
  fields: [
    { name: 'financialYear', type: 'text', required: true, unique: true, index: true },
    { name: 'lastNumber', type: 'number', required: true, defaultValue: 0, min: 0 },
  ],
}
