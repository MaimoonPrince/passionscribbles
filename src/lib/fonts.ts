import { Anek_Devanagari, Anek_Latin, Anek_Tamil } from 'next/font/google'

// One family across three scripts (docs/05, section 3; D-021). Self-hosted by Next.js at build time,
// so visitors never contact Google. Weights 400, 500, 600 and 800 only.
// (next/font needs literal options at each call, so the weights are repeated rather than shared.)

// `subsets` only chooses what is preloaded; the latin-ext file (₹ and accented letters) still loads when used.
export const anekLatin = Anek_Latin({
  subsets: ['latin'],
  weight: ['400', '500', '600', '800'],
  variable: '--font-anek-latin',
  display: 'swap',
})

// Tamil and Hindi glyphs download only when a page actually uses them (unicode-range), so no preload.
export const anekTamil = Anek_Tamil({
  subsets: ['tamil'],
  weight: ['400', '500', '600', '800'],
  variable: '--font-anek-tamil',
  display: 'swap',
  preload: false,
})

export const anekDevanagari = Anek_Devanagari({
  subsets: ['devanagari'],
  weight: ['400', '500', '600', '800'],
  variable: '--font-anek-devanagari',
  display: 'swap',
  preload: false,
})

export const fontVariables = [anekLatin.variable, anekTamil.variable, anekDevanagari.variable].join(' ')
