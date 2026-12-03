import type { CollectionConfig } from 'payload'

import { coursesRead, coursesWrite } from '@/access/courses'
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

// Courses for the listing and course page (docs/05 section 7; founder form section D).
export const Courses: CollectionConfig = {
  slug: 'courses',
  labels: { singular: 'Course', plural: 'Courses' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'published', 'updatedAt'] },
  access: { read: coursesRead, create: coursesWrite, update: coursesWrite, delete: coursesWrite },
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    slugField,
    publishedField,
    {
      name: 'subject',
      type: 'select',
      required: true,
      defaultValue: 'handwriting',
      options: [
        { label: 'Handwriting', value: 'handwriting' },
        { label: 'Drawing', value: 'drawing' },
        { label: 'Other', value: 'other' },
      ],
      admin: { position: 'sidebar', description: 'Drawing courses show under the Drawing tab; the rest under Courses (D-052).' },
    },
    descriptionField,
    coverField,
    {
      type: 'row',
      fields: [
        { name: 'classesPerWeek', label: 'Classes a week', type: 'number', min: 1 },
        { name: 'sessionMinutes', label: 'Minutes per class', type: 'number', min: 1 },
        { name: 'length', label: 'Total length', type: 'text', localized: true, admin: { description: 'e.g. "3 months"' } },
        {
          name: 'mode',
          type: 'select',
          options: [
            { label: 'Online', value: 'online' },
            { label: 'In Mogappair', value: 'offline' },
            { label: 'Online and in Mogappair', value: 'both' },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'feePaise',
          label: 'Fee in India (paise)',
          type: 'number',
          min: 0,
          validate: (v: number | null | undefined) => (v == null || Number.isInteger(v) ? true : 'Whole paise only: ₹2,499 is 249900'),
        },
        {
          name: 'billing',
          type: 'select',
          defaultValue: 'per-month',
          options: [
            { label: 'Per month', value: 'per-month' },
            { label: 'Whole course', value: 'full-course' },
          ],
        },
        { name: 'feeConfirmed', label: 'Fee confirmed by Maimoon', type: 'checkbox', defaultValue: false },
      ],
    },
    {
      name: 'requiredWorkbook',
      label: 'Compulsory workbook',
      type: 'relationship',
      relationTo: 'products',
      admin: { description: 'Added to the bag with the course (R5).' },
    },
    badgeField,
    ...proofFields,
    listField('learn', "What you'll learn", 8),
    listField('promises', 'Three promises beside the button', 3),
    { name: 'whoFor', label: "Who it's for", type: 'textarea', localized: true },
    faqField,
  ],
}
