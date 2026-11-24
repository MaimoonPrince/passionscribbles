import { describe, expect, it } from 'vitest'

import { settingsRead, settingsUpdate } from '@/access/settings'
import { Products } from '@/collections/Products'
import { Settings } from '@/globals/Settings'
import {
  toPublicSettings,
  validateGstin,
  validateGstOff,
  validateGstRate,
  validateHsnCode,
  validateHttpsUrl,
  validatePinCode,
  validateWhatsappNumber,
  validateWholePaise,
} from '@/lib/settings'

const req = (user: { id: number; role: 'owner' | 'editor' | 'fulfilment' } | null) => ({ req: { user } }) as never

describe('Settings access: the business details are staff-only', () => {
  it('any staff member can read them (fulfilment needs the FROM address for labels)', () => {
    expect(settingsRead(req({ id: 1, role: 'owner' }))).toBe(true)
    expect(settingsRead(req({ id: 2, role: 'editor' }))).toBe(true)
    expect(settingsRead(req({ id: 3, role: 'fulfilment' }))).toBe(true)
  })

  it('visitors cannot read them through the API', () => {
    expect(settingsRead(req(null))).toBe(false)
  })

  it('only the owner can change them', () => {
    expect(settingsUpdate(req({ id: 1, role: 'owner' }))).toBe(true)
    expect(settingsUpdate(req({ id: 2, role: 'editor' }))).toBe(false)
    expect(settingsUpdate(req({ id: 3, role: 'fulfilment' }))).toBe(false)
    expect(settingsUpdate(req(null))).toBe(false)
  })
})

describe('toPublicSettings: what the website may show', () => {
  const full = {
    id: 1,
    whatsappNumber: '919800000000',
    email: 'hello@example.com',
    instagramUrl: 'https://instagram.com/passion_scribbles',
    youtubeUrl: '',
    publicArea: 'Anna Nagar West',
    sellerName: 'Seller',
    addressLine1: 'Door 1, Street',
    addressLine2: 'Mogappair West',
    city: 'Chennai',
    pinCode: '600037',
    labelPhone: '919800000001',
    gstEnabled: false,
    shippingIndiaPaise: 18000,
    shippingConfirmed: false,
    orderAlertEmail: 'alerts@example.com',
  }

  it('keeps only the WhatsApp number, email, social links and the public area', () => {
    expect(toPublicSettings(full)).toEqual({
      whatsappNumber: '919800000000',
      email: 'hello@example.com',
      instagramUrl: 'https://instagram.com/passion_scribbles',
      youtubeUrl: null,
      publicArea: 'Anna Nagar West',
    })
  })

  it('never exposes the seller name, address, label phone, GST switch, shipping fields or alert email', () => {
    const shown = JSON.stringify(toPublicSettings(full))
    for (const secret of ['Seller', 'Door 1', 'Mogappair', 'Chennai', '600037', '919800000001', 'gst', 'alerts@', '18000', 'shipping']) {
      expect(shown).not.toContain(secret)
    }
  })

  it('turns empty or missing values into null so the page can hide them', () => {
    expect(toPublicSettings({})).toEqual({ whatsappNumber: null, email: null, instagramUrl: null, youtubeUrl: null, publicArea: null })
  })
})

describe('field checks', () => {
  it.each([
    ['919884600000', true],
    ['9198846 00000', 'Digits only, with the country code, e.g. 919876543210'],
    ['+919884600000', 'Digits only, with the country code, e.g. 919876543210'],
    ['98846', 'Digits only, with the country code, e.g. 919876543210'],
  ])('WhatsApp number %s', (value, expected) => {
    expect(validateWhatsappNumber(value)).toBe(expected)
  })

  it('allows an empty WhatsApp number (the button just stays hidden)', () => {
    expect(validateWhatsappNumber('')).toBe(true)
    expect(validateWhatsappNumber(null)).toBe(true)
  })

  it.each([
    ['600037', true],
    ['60037', 'Six digits, e.g. 600037'],
    ['6000 37', 'Six digits, e.g. 600037'],
  ])('PIN code %s', (value, expected) => {
    expect(validatePinCode(value)).toBe(expected)
  })

  it.each([
    ['https://instagram.com/passion_scribbles', true],
    ['', true],
    ['http://instagram.com/x', 'A full https:// link'],
    ['javascript:alert(1)', 'A full https:// link'],
    ['instagram.com/x', 'A full https:// link'],
  ])('social link %s', (value, expected) => {
    expect(validateHttpsUrl(value)).toBe(expected)
  })

  it.each([
    [18000, true],
    [0, true],
    [180.5, 'Whole paise only: ₹180 is 18000'],
    [-1, 'Whole paise only: ₹180 is 18000'],
    [Number.MAX_SAFE_INTEGER + 2, 'Whole paise only: ₹180 is 18000'],
    [null, 'Whole paise only: ₹180 is 18000'],
  ])('shipping amount %s', (value, expected) => {
    expect(validateWholePaise(value)).toBe(expected)
  })
})

// GST stays off until tax invoices are built with her accountant (D-018; plan R6 step 3).
describe('GST fields, hidden while GST is off', () => {
  it('refuses to switch GST invoices on, because tax invoices are not built yet', () => {
    expect(validateGstOff(false)).toBe(true)
    expect(validateGstOff(null)).toBe(true)
    expect(validateGstOff(true)).toBe('Tax invoices are not built yet. Ask before turning this on.')
  })

  it.each([
    ['33ABCDE1234F1Z5', true],
    ['', true],
    [null, true],
    ['33abcde1234f1z5', 'A 15-character GSTIN, e.g. 33ABCDE1234F1Z5'],
    ['33ABCDE1234F1Z', 'A 15-character GSTIN, e.g. 33ABCDE1234F1Z5'],
    ['33ABCDE1234F1X5', 'A 15-character GSTIN, e.g. 33ABCDE1234F1Z5'],
  ])('GSTIN %s', (value, expected) => {
    expect(validateGstin(value)).toBe(expected)
  })

  it.each([
    ['4901', true],
    ['49011010', true],
    ['', true],
    ['490', 'HSN code: 4 to 8 digits'],
    ['49O1', 'HSN code: 4 to 8 digits'],
  ])('HSN code %s', (value, expected) => {
    expect(validateHsnCode(value)).toBe(expected)
  })

  it.each([
    [0, true],
    [5, true],
    [null, true],
    [2.5, 'A whole percentage from 0 to 100'],
    [-1, 'A whole percentage from 0 to 100'],
    [101, 'A whole percentage from 0 to 100'],
  ])('GST rate %s', (value, expected) => {
    expect(validateGstRate(value)).toBe(expected)
  })

  it('keeps the product GST fields out of admin until GST is built', () => {
    const variants = Products.fields.find((f) => 'name' in f && f.name === 'variants') as { fields: { name?: string; admin?: { hidden?: boolean } }[] }
    for (const name of ['hsnCode', 'gstRatePercent']) {
      expect(variants.fields.find((f) => f.name === name)?.admin?.hidden).toBe(true)
    }
  })

  it('shows the GSTIN only while GST is on, and takes the seller state from the list', () => {
    const fields = JSON.stringify(Settings.fields, (_k, v) => (typeof v === 'function' ? v.toString() : v))
    expect(fields).toContain('"name":"gstin"')
    expect(fields).toContain('"name":"sellerState"')
    const gstin = findField(Settings.fields as AnyField[], 'gstin') as { admin?: { condition?: (data: unknown) => boolean } }
    expect(gstin.admin?.condition?.({ gstEnabled: false })).toBe(false)
    expect(gstin.admin?.condition?.({ gstEnabled: true })).toBe(true)
    const state = findField(Settings.fields as AnyField[], 'sellerState') as { options?: string[] }
    expect(state.options).toContain('Tamil Nadu')
  })
})

type AnyField = { name?: string; fields?: AnyField[] }
function findField(fields: AnyField[], name: string): AnyField | undefined {
  for (const f of fields) {
    if (f.name === name) return f
    const inner = f.fields && findField(f.fields, name)
    if (inner) return inner
  }
  return undefined
}
