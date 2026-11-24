import type { Access, CollectionConfig, Field } from 'payload'

import { noOne } from '@/access/orders'
import { hasRole } from '@/access/users'

type Staff = Parameters<typeof hasRole>[0]

// Messages from the contact form (docs/05 6.3; plan R7). They hold a visitor's name, contact and
// message, so only the owner and fulfilment staff see them (editors work on content, not customer
// data). Only the contact form creates them, on the server; what the visitor sent can't be edited.
const ordersStaff: Access = ({ req: { user } }) => hasRole(user as Staff, 'owner', 'fulfilment')
const ownerOnly: Access = ({ req: { user } }) => hasRole(user as Staff, 'owner')
const sent = { create: noOne, update: noOne }

export const ENQUIRY_KINDS = ['general', 'course', 'workbook', 'school', 'other'] as const

const fixed = (field: Field): Field => ({ ...field, access: sent }) as Field

export const Enquiries: CollectionConfig = {
  slug: 'enquiries',
  labels: { singular: 'Enquiry', plural: 'Enquiries' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'kind', 'status', 'createdAt'],
    hidden: ({ user }) => !hasRole(user as Staff, 'owner', 'fulfilment'),
  },
  defaultSort: '-createdAt',
  access: { read: ordersStaff, create: noOne, update: ordersStaff, delete: ownerOnly },
  fields: [
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'new',
      options: [
        { value: 'new', label: 'New' },
        { value: 'replied', label: 'Replied' },
        { value: 'closed', label: 'Closed' },
      ],
      admin: { position: 'sidebar' },
    },
    fixed({ name: 'kind', label: 'About', type: 'select', required: true, options: ENQUIRY_KINDS.map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) })) }),
    {
      type: 'row',
      fields: [
        fixed({ name: 'name', type: 'text', required: true }),
        fixed({ name: 'email', type: 'email' }),
        fixed({ name: 'phone', label: 'Phone or WhatsApp', type: 'text' }),
      ],
    },
    fixed({ name: 'message', type: 'textarea', required: true }),
    fixed({ name: 'language', type: 'select', defaultValue: 'en', options: ['en', 'ta', 'hi'].map((value) => ({ value, label: value })) }),
  ],
}
