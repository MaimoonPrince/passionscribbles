import type { CollectionConfig } from 'payload'

import { batchesRead, batchesWrite } from '@/access/courses'
import { publishedField } from '@/collections/shared-fields'
import { validateTime } from '@/lib/catalogue/batches'

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((d) => ({ label: d[0].toUpperCase() + d.slice(1), value: d }))

// One batch of a course: when it meets and how many seats (docs/05 section 7.3; founder form Q35–37).
export const Batches: CollectionConfig = {
  slug: 'batches',
  labels: { singular: 'Batch', plural: 'Batches' },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'course', 'startDate', 'published'] },
  access: { read: batchesRead, create: batchesWrite, update: batchesWrite, delete: batchesWrite },
  fields: [
    { name: 'name', type: 'text', required: true, admin: { description: 'For you, e.g. "Jan 2027 · Tue/Thu/Fri evening"' } },
    { name: 'course', type: 'relationship', relationTo: 'courses', required: true },
    publishedField,
    {
      type: 'row',
      fields: [
        { name: 'days', type: 'select', hasMany: true, required: true, options: DAYS },
        { name: 'startTime', label: 'Starts (India time)', type: 'text', required: true, validate: validateTime },
        { name: 'endTime', label: 'Ends (India time)', type: 'text', required: true, validate: validateTime },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'mode',
          type: 'select',
          required: true,
          options: [
            { label: 'Online', value: 'online' },
            { label: 'In Mogappair', value: 'offline' },
          ],
        },
        { name: 'startDate', label: 'First class', type: 'date', required: true, admin: { date: { pickerAppearance: 'dayOnly' } } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'seatLimit', label: 'Seats', type: 'number', required: true, min: 1 },
        {
          name: 'seatsTaken',
          label: 'Seats taken',
          type: 'number',
          min: 0,
          defaultValue: 0,
          admin: { description: 'Type it in for now; online enrolment counts it from R5.' },
        },
      ],
    },
  ],
}
