import type { CollectionConfig, Field } from 'payload'

import { noOne, ordersRead } from '@/access/orders'
import { hasRole } from '@/access/users'
import { orderEndpoints } from '@/lib/orders/endpoints'
import { ORDER_STATUSES } from '@/lib/orders/state'

const options = (values: readonly string[]) => values.map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }))
const locked = { create: noOne, update: noOne } // belt and braces: even if collection access ever changed
const paise = (name: string, label: string): Field => ({ name, label, type: 'number', min: 0, access: locked })
const text = (name: string, label?: string): Field => ({ name, label, type: 'text' })
const date = (name: string, label: string): Field => ({ name, label, type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' } } })

// One order (docs/02 section 6, docs/05 section 8, plan R5 data change 2). Saved "pending" first, then
// paid online (Razorpay) or on WhatsApp (marked paid by staff). Read-only in admin: changes happen only
// through the named actions (R5 step 17), which call the state machine.
export const Orders: CollectionConfig = {
  slug: 'orders',
  labels: { singular: 'Order', plural: 'Orders' },
  admin: {
    useAsTitle: 'code',
    defaultColumns: ['code', 'status', 'paymentChoice', 'totalPaise', 'createdAt'],
    hidden: ({ user }) => !hasRole(user as Parameters<typeof hasRole>[0], 'owner', 'fulfilment'),
  },
  defaultSort: '-createdAt',
  access: { read: ordersRead, create: noOne, update: noOne, delete: noOne },
  // Named staff actions (Mark as paid (UPI), Mark shipped, Mark delivered, Cancel): src/lib/orders/actions.ts
  endpoints: orderEndpoints,
  fields: [
    // The founder's buttons (Mark as paid (UPI), Mark shipped, Mark delivered, Cancel). Not stored.
    { name: 'actions', type: 'ui', admin: { position: 'sidebar', components: { Field: '/components/admin/order-actions#OrderActions' } } },
    // Print invoice (and labels), Send invoice on WhatsApp, Send tracking on WhatsApp (plan R6). Not stored.
    { name: 'invoiceActions', type: 'ui', admin: { position: 'sidebar', components: { Field: '/components/admin/invoice-actions#InvoiceActions' } } },
    { name: 'code', type: 'text', required: true, unique: true, index: true, admin: { description: 'e.g. PS-1042. Customers quote this on WhatsApp.' } },
    // SHA-256 of the private order-link token. The token itself is never stored.
    { name: 'accessTokenHash', type: 'text', required: true, unique: true, index: true, hidden: true, access: { read: noOne, ...locked } },
    { name: 'status', type: 'select', required: true, defaultValue: 'pending', index: true, options: options(ORDER_STATUSES), access: locked },
    {
      type: 'row',
      fields: [
        { name: 'paymentChoice', label: 'Payment', type: 'select', required: true, options: [{ value: 'online', label: 'Pay online' }, { value: 'whatsapp', label: 'Pay on WhatsApp' }] },
        { name: 'provider', type: 'select', options: [{ value: 'razorpay', label: 'Razorpay' }] },
        { name: 'providerOrderId', label: 'Razorpay order ID', type: 'text', index: true },
        text('providerPaymentId', 'Razorpay payment ID'),
        { name: 'currency', type: 'select', required: true, defaultValue: 'INR', options: [{ value: 'INR', label: 'INR' }] },
      ],
    },
    {
      name: 'items',
      type: 'array',
      required: true,
      minRows: 1,
      admin: { description: 'A copy taken when the order was placed. Later price changes never alter it.' },
      fields: [
        text('productId'),
        text('variantId'),
        text('title'),
        text('label'),
        { name: 'format', type: 'select', options: options(['hardcopy', 'pdf']) },
        { name: 'style', type: 'select', options: options(['straight', 'slanting', 'both']) },
        paise('unitPaise', 'Unit (paise)'),
        { name: 'quantity', type: 'number', min: 1 },
        paise('linePaise', 'Line (paise)'),
      ],
    },
    { type: 'row', fields: [paise('subtotalPaise', 'Subtotal (paise)'), paise('shippingPaise', 'Shipping (paise)'), paise('totalPaise', 'Total (paise)')] },
    {
      type: 'collapsible',
      label: 'Customer',
      fields: [
        { type: 'row', fields: [{ name: 'name', type: 'text', required: true }, { name: 'phone', label: 'WhatsApp number', type: 'text', required: true }, { name: 'email', type: 'email', required: true }] },
        {
          name: 'address',
          type: 'group',
          admin: { description: 'Only for orders with a hard copy.' },
          fields: [text('line1', 'Address line 1'), text('line2', 'Address line 2'), text('city', 'City'), text('state', 'State'), text('pin', 'PIN code')],
        },
        { type: 'row', fields: [{ name: 'country', type: 'text', defaultValue: 'IN' }, { name: 'language', type: 'select', defaultValue: 'en', options: options(['en', 'ta', 'hi']) }] },
        { type: 'row', fields: [date('consentAt', 'Agreed to the terms at'), text('consentTextVersion', 'Wording version agreed to')] },
      ],
    },
    {
      type: 'collapsible',
      label: 'Payment and posting',
      fields: [
        { type: 'row', fields: [text('upiReference', 'UPI reference'), paise('amountReceivedPaise', 'Amount received (paise)'), date('paidAt', 'Paid at')] },
        { type: 'row', fields: [text('courier', 'Courier'), text('trackingNumber', 'Tracking number'), date('shippedAt', 'Shipped at'), date('deliveredAt', 'Delivered at')] },
      ],
    },
    {
      type: 'collapsible',
      label: 'Invoice',
      // Set once, inside the transaction that marks the order paid (src/lib/orders/db.ts; plan R6).
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'invoiceNumber', label: 'Invoice number', type: 'text', unique: true, index: true, access: locked, admin: { description: 'e.g. PS/26-27/0001. Given when the order is paid.' } },
            { name: 'invoicedAt', label: 'Invoice date', type: 'date', access: locked, admin: { date: { pickerAppearance: 'dayAndTime' } } },
          ],
        },
        // The seller details printed on this invoice, copied from Settings at payment so later edits never change it.
        { name: 'invoiceSeller', label: 'Seller on this invoice', type: 'json', access: locked },
      ],
    },
    // SHA-256 of the private invoice-link token (emailed at payment, renewed by "Send invoice on WhatsApp").
    { name: 'invoiceTokenHash', type: 'text', unique: true, index: true, hidden: true, access: { read: noOne, ...locked } },
    {
      name: 'statusHistory',
      label: 'Status history',
      type: 'array',
      access: locked,
      fields: [
        { type: 'row', fields: [{ name: 'from', type: 'text' }, { name: 'to', type: 'text' }, date('at', 'When')] },
        { type: 'row', fields: [{ name: 'by', type: 'relationship', relationTo: 'users', admin: { description: 'Empty when the system did it.' } }, text('reason', 'Why')] },
      ],
    },
  ],
}
