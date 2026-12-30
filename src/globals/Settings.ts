import type { GlobalConfig } from 'payload'

import { settingsRead, settingsUpdate } from '@/access/settings'
import { INDIAN_STATES } from '@/lib/orders/details'
import {
  SHIPPING_INDIA_DEFAULT_PAISE,
  validateGstin,
  validateGstOff,
  validateHttpsUrl,
  validatePinCode,
  validateWhatsappNumber,
  validateWholePaise,
} from '@/lib/settings'

// Business details for the website, invoices and parcel labels (docs/05 sections 8 and 9; docs/06 step 1).
// Field help mirrors docs/07-founder-form.md, section A.
export const Settings: GlobalConfig = {
  slug: 'settings',
  label: 'Settings',
  access: { read: settingsRead, update: settingsUpdate },
  admin: { description: 'Business details. Only the owner can change these.' },
  fields: [
    {
      type: 'collapsible',
      label: 'Website',
      fields: [
        {
          name: 'whatsappNumber',
          label: 'WhatsApp number for orders',
          type: 'text',
          validate: validateWhatsappNumber,
          admin: { description: 'Digits only, with the country code (e.g. 919876543210). Leave empty to hide every WhatsApp button.' },
        },
        { name: 'email', label: 'Email customers can write to', type: 'email' },
        {
          name: 'publicArea',
          label: 'Area shown on the Contact page',
          type: 'text',
          maxLength: 60,
          admin: { description: 'The area only, e.g. "Mogappair, Chennai". Never the street or door number.' },
        },
        { name: 'instagramUrl', label: 'Instagram link', type: 'text', validate: validateHttpsUrl },
        { name: 'youtubeUrl', label: 'YouTube link', type: 'text', validate: validateHttpsUrl },
        {
          name: 'logo',
          type: 'upload',
          relationTo: 'media',
          admin: { description: 'PNG or WebP with a clear background, at least 600 px wide. Until then the header shows the name in type.' },
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Orders and shipping',
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'shippingIndiaPaise',
              label: 'Shipping in India (paise)',
              type: 'number',
              required: true,
              defaultValue: SHIPPING_INDIA_DEFAULT_PAISE,
              min: 0,
              validate: validateWholePaise,
              admin: { description: 'One charge per order with a hard copy. In paise: ₹180 = 18000. PDF-only orders pay no shipping.' },
            },
            { name: 'shippingConfirmed', label: 'Shipping charge confirmed by Maimoon', type: 'checkbox', defaultValue: false },
          ],
        },
        {
          name: 'orderAlertEmail',
          label: 'Email for new-order alerts',
          type: 'email',
          admin: { description: 'Every new order is emailed here, in case a customer never presses send on WhatsApp. Never shown on the website.' },
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Invoices and parcel labels (never shown on the website)',
      fields: [
        { name: 'sellerName', label: 'Seller name on invoices', type: 'text', admin: { description: 'Your name or the business name (form Q1).' } },
        { name: 'addressLine1', label: 'FROM address: line 1', type: 'text', admin: { description: 'Exactly as a courier should read it (form Q2). Printed on invoices and parcel labels only.' } },
        { name: 'addressLine2', label: 'FROM address: line 2', type: 'text' },
        { name: 'city', label: 'City', type: 'text' },
        { name: 'sellerState', label: 'State', type: 'select', options: [...INDIAN_STATES] },
        { name: 'pinCode', label: 'PIN code', type: 'text', validate: validatePinCode },
        { name: 'labelPhone', label: 'Phone printed on parcel labels', type: 'text', admin: { description: 'Digits with the country code (form Q3).' } },
        {
          name: 'gstEnabled',
          label: 'GST invoices',
          type: 'checkbox',
          defaultValue: false,
          validate: validateGstOff,
          admin: { description: 'Leave off. Turn on only after GST registration, with your accountant (D-018).' },
        },
        // Shown only once GST is on (docs/05 8.4: build the fields now, hidden while off).
        { name: 'gstin', label: 'GSTIN', type: 'text', validate: validateGstin, admin: { condition: (data) => Boolean(data?.gstEnabled) } },
      ],
    },
  ],
}
