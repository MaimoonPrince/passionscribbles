import type { CollectionConfig } from 'payload'

import { noOne } from '@/access/orders'
import { paymentEventsRead } from '@/access/payment-events'
import { hasRole } from '@/access/users'

// One row per payment-provider event (docs/02 section 6; plan R5 data change 3). The unique event ID
// is how a replayed webhook is noticed: the second insert fails and the event is ignored.
// Holds no personal data: never the webhook body, only its ID, type, order and what we did with it.
export const PaymentEvents: CollectionConfig = {
  slug: 'payment-events',
  labels: { singular: 'Payment event', plural: 'Payment events' },
  admin: {
    useAsTitle: 'eventId',
    defaultColumns: ['eventId', 'type', 'order', 'result', 'receivedAt'],
    hidden: ({ user }) => !hasRole(user as Parameters<typeof hasRole>[0], 'owner'),
  },
  defaultSort: '-receivedAt',
  access: { read: paymentEventsRead, create: noOne, update: noOne, delete: noOne },
  fields: [
    { name: 'provider', type: 'select', required: true, options: [{ value: 'razorpay', label: 'Razorpay' }] },
    { name: 'eventId', label: 'Event ID', type: 'text', required: true, unique: true, index: true },
    { name: 'type', type: 'text', required: true, admin: { description: 'e.g. payment.captured' } },
    { name: 'order', type: 'relationship', relationTo: 'orders' },
    { name: 'receivedAt', type: 'date', required: true, admin: { date: { pickerAppearance: 'dayAndTime' } } },
    {
      name: 'result',
      type: 'select',
      required: true,
      options: [
        { value: 'processed', label: 'Processed' },
        { value: 'duplicate', label: 'Duplicate (ignored)' },
        { value: 'amount_mismatch', label: 'Amount or currency did not match' },
        { value: 'unknown_order', label: 'Unknown order' },
        { value: 'ignored', label: 'Ignored (no action needed)' },
      ],
    },
  ],
}
