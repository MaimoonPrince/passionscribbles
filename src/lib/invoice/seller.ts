// The seller details printed on an invoice and the FROM label, copied from Settings when the order
// is paid (plan R6 step 5). Freezing them means a later address change never alters an issued invoice.

export type InvoiceSeller = {
  name: string | null
  addressLine1: string | null
  addressLine2: string | null
  city: string | null
  state: string | null
  pin: string | null
  phone: string | null
  email: string | null
}

type SettingsLike = Partial<Record<'sellerName' | 'addressLine1' | 'addressLine2' | 'city' | 'sellerState' | 'pinCode' | 'labelPhone' | 'email', string | null>>

const orNull = (v: string | null | undefined) => (v && v.trim() ? v.trim() : null)

// Picks the fields one by one, so nothing else in Settings can reach an invoice.
export function sellerSnapshot(s: SettingsLike): InvoiceSeller {
  return {
    name: orNull(s.sellerName),
    addressLine1: orNull(s.addressLine1),
    addressLine2: orNull(s.addressLine2),
    city: orNull(s.city),
    state: orNull(s.sellerState),
    pin: orNull(s.pinCode),
    phone: orNull(s.labelPhone),
    email: orNull(s.email),
  }
}
