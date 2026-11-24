import { describe, expect, it } from 'vitest'

import { sellerSnapshot } from '@/lib/invoice/seller'

// The seller details frozen onto an invoice at payment (plan R6 step 5): exactly the invoice and
// label fields, nothing else from Settings.
describe('sellerSnapshot', () => {
  const settings = {
    id: 1,
    sellerName: ' Seller Name ',
    addressLine1: 'Door 1, Street',
    addressLine2: '',
    city: 'Chennai',
    sellerState: 'Tamil Nadu',
    pinCode: '600037',
    labelPhone: '919800000001',
    email: 'hello@example.com',
    whatsappNumber: '919800000000',
    orderAlertEmail: 'alerts@example.com',
    shippingIndiaPaise: 18000,
    gstEnabled: false,
    gstin: null,
    instagramUrl: 'https://instagram.com/x',
  }

  it('copies only the seller name, address, label phone and email, trimmed, with empty values as null', () => {
    expect(sellerSnapshot(settings)).toEqual({
      name: 'Seller Name',
      addressLine1: 'Door 1, Street',
      addressLine2: null,
      city: 'Chennai',
      state: 'Tamil Nadu',
      pin: '600037',
      phone: '919800000001',
      email: 'hello@example.com',
    })
  })

  it('never copies the WhatsApp number, alert email, shipping, GST or social fields', () => {
    const shown = JSON.stringify(sellerSnapshot(settings))
    for (const other of ['919800000000', 'alerts@', '18000', 'instagram', 'gst']) expect(shown).not.toContain(other)
  })

  it('works before Settings has ever been saved', () => {
    expect(sellerSnapshot({})).toEqual({ name: null, addressLine1: null, addressLine2: null, city: null, state: null, pin: null, phone: null, email: null })
  })
})
