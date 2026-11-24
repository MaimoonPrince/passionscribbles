// The invoice's "total in words" line, in the Indian system: thousand, lakh (1,00,000), crore
// (1,00,00,000). Works on whole paise with integer maths only.

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

// 0–99
function belowHundred(n: number): string {
  if (n < 20) return ONES[n]
  return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '')
}

// 1–99,99,99,999 and above (crores may themselves run into lakhs and crores)
function words(n: number): string {
  const parts: string[] = []
  const crore = Math.floor(n / 10_000_000)
  const lakh = Math.floor((n % 10_000_000) / 100_000)
  const thousand = Math.floor((n % 100_000) / 1000)
  const hundred = Math.floor((n % 1000) / 100)
  const rest = n % 100
  if (crore) parts.push(`${words(crore)} crore`)
  if (lakh) parts.push(`${belowHundred(lakh)} lakh`)
  if (thousand) parts.push(`${belowHundred(thousand)} thousand`)
  if (hundred) parts.push(`${ONES[hundred]} hundred`)
  if (rest) parts.push(parts.length ? `and ${belowHundred(rest)}` : belowHundred(rest))
  return parts.join(' ')
}

export function amountInWords(paise: number): string {
  if (!Number.isSafeInteger(paise) || paise < 0) throw new Error(`Amount must be whole paise, got ${paise}`)
  const rupees = Math.floor(paise / 100)
  const p = paise % 100
  const r = rupees ? words(rupees) : 'zero'
  return `Rupees ${r}${p ? ` and ${belowHundred(p)} paise` : ''} only`
}
