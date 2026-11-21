import { describe, expect, it } from 'vitest'

import { settingsRead, settingsUpdate } from '@/access/settings'
import { toPublicSettings, validateHttpsUrl, validatePinCode, validateWhatsappNumber, validateWholePaise } from '@/lib/settings'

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

  it('keeps only the WhatsApp number, email and social links', () => {
    expect(toPublicSettings(full)).toEqual({
      whatsappNumber: '919800000000',
      email: 'hello@example.com',
      instagramUrl: 'https://instagram.com/passion_scribbles',
      youtubeUrl: null,
    })
  })

  it('never exposes the seller name, address, label phone, GST switch, shipping fields or alert email', () => {
    const shown = JSON.stringify(toPublicSettings(full))
    for (const secret of ['Seller', 'Door 1', 'Mogappair', 'Chennai', '600037', '919800000001', 'gst', 'alerts@', '18000', 'shipping']) {
      expect(shown).not.toContain(secret)
    }
  })

  it('turns empty or missing values into null so the page can hide them', () => {
    expect(toPublicSettings({})).toEqual({ whatsappNumber: null, email: null, instagramUrl: null, youtubeUrl: null })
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
