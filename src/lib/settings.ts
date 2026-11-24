// What the public website may show from the Settings global. Everything else in Settings
// (seller name, FROM address, label phone, GST switch) stays in admin, invoices and labels.

export type PublicSettings = {
  whatsappNumber: string | null
  email: string | null
  instagramUrl: string | null
  youtubeUrl: string | null
  publicArea: string | null // the area for the Contact page, never the street (docs/05 6.3)
}

type SettingsLike = Partial<Record<'whatsappNumber' | 'email' | 'instagramUrl' | 'youtubeUrl' | 'publicArea', string | null>>

const orNull = (v: string | null | undefined) => (v && v.trim() ? v.trim() : null)

export function toPublicSettings(doc: SettingsLike): PublicSettings {
  return {
    whatsappNumber: orNull(doc.whatsappNumber),
    email: orNull(doc.email),
    instagramUrl: orNull(doc.instagramUrl),
    youtubeUrl: orNull(doc.youtubeUrl),
    publicArea: orNull(doc.publicArea),
  }
}

// Field checks used by the Settings global (and unit-tested).
export const validateWhatsappNumber = (v: string | null | undefined): true | string =>
  !v || /^\d{11,15}$/.test(v) ? true : 'Digits only, with the country code, e.g. 919876543210'

export const validatePinCode = (v: string | null | undefined): true | string =>
  !v || /^\d{6}$/.test(v) ? true : 'Six digits, e.g. 600037'

// ₹180 packing and shipping in India, from the workshop flyer (docs/02 section 9; unconfirmed).
// Used until the owner first saves Settings, since an unsaved global has no stored value yet.
export const SHIPPING_INDIA_DEFAULT_PAISE = 18000

export const validateWholePaise =(v: number | null | undefined): true | string =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 ? true : 'Whole paise only: ₹180 is 18000'

export const validateHttpsUrl =(v: string | null | undefined): true | string => {
  if (!v) return true
  try {
    return new URL(v).protocol === 'https:' && /^https:\/\//.test(v) ? true : 'A full https:// link'
  } catch {
    return 'A full https:// link'
  }
}

// GST stays off (D-018): the invoice has no tax lines yet, so switching it on would print a wrong
// invoice. Building tax invoices, with her accountant, is what lifts this check.
export const validateGstOff = (v: boolean | null | undefined): true | string =>
  v ? 'Tax invoices are not built yet. Ask before turning this on.' : true

// Two digits for the state, the 10-character PAN, the entity number, "Z", and a check character.
export const validateGstin = (v: string | null | undefined): true | string =>
  !v || /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v) ? true : 'A 15-character GSTIN, e.g. 33ABCDE1234F1Z5'

export const validateHsnCode = (v: string | null | undefined): true | string => (!v || /^\d{4,8}$/.test(v) ? true : 'HSN code: 4 to 8 digits')

export const validateGstRate = (v: number | null | undefined): true | string =>
  v == null || (Number.isInteger(v) && v >= 0 && v <= 100) ? true : 'A whole percentage from 0 to 100'
