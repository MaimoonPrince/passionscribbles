// Money is stored as whole paise (₹1 = 100 paise). Format only for display.
export function formatInr(paise: number): string {
  if (!Number.isInteger(paise)) throw new Error(`Amount must be whole paise, got ${paise}`)
  const digits = paise % 100 === 0 ? 0 : 2
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(paise / 100)
}

// What the founder types in admin ("1980", "1,980.50", "₹1,980") as whole paise, without floating-point
// maths. Null for anything else, so a typo is never guessed at. Up to ₹99,99,999.99.
export function rupeesToPaise(text: string): number | null {
  const m = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(text.trim().replace(/^₹/, '').replace(/,/g, ''))
  return m ? Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0')) : null
}
