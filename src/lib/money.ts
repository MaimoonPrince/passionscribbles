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
