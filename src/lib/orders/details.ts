import { z } from 'zod'

import { BagItems } from '@/lib/checkout/price'

// What the checkout form sends (docs/05 8.1 step 2; plan R5 step 10). Validated on the server; any
// amount, status or other field the browser adds is dropped. Name and address take English letters
// and digits only, because couriers and the PDF label need them (docs/05 8.1, to confirm with the founder).

// The checkbox wording the buyer agreed to. Bump it whenever the consent text in the copy files changes.
export const CONSENT_TEXT_VERSION = '2026-11-21'

export const INDIAN_STATES = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh',
  'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep',
  'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry',
  'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand',
  'West Bengal',
] as const

const addressLine = /^[A-Za-z0-9 ,.'#/()&:-]+$/

// A WhatsApp number as digits with the country code. Ten digits starting 6–9 are taken as Indian.
const phone = z.string().transform((raw, ctx) => {
  const plus = raw.trim().startsWith('+')
  const digits = raw.replace(/[\s()-]/g, '').replace(/^\+/, '')
  if (/^\d+$/.test(digits)) {
    if (plus && digits.length >= 8 && digits.length <= 15) return digits
    if (!plus && /^[6-9]\d{9}$/.test(digits)) return `91${digits}`
    if (!plus && /^91[6-9]\d{9}$/.test(digits)) return digits
  }
  ctx.addIssue({ code: 'custom', message: 'phone' })
  return z.NEVER
})

export const CheckoutDetails = z.object({
  items: BagItems,
  name: z.string().trim().regex(/^[A-Za-z][A-Za-z .'-]{1,79}$/),
  phone,
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  address: z
    .object({
      line1: z.string().trim().min(2).max(100).regex(addressLine),
      line2: z.string().trim().max(100).regex(addressLine).or(z.literal('')).optional(),
      city: z.string().trim().regex(/^[A-Za-z][A-Za-z .'-]{1,49}$/),
      state: z.enum(INDIAN_STATES),
      pin: z.string().trim().regex(/^[1-9]\d{5}$/),
    })
    .optional(),
  consent: z.literal(true),
  paymentChoice: z.enum(['online', 'whatsapp']),
  language: z.enum(['en', 'ta', 'hi']),
})
export type CheckoutDetails = z.infer<typeof CheckoutDetails>
