import type { Locale } from '@/lib/i18n'

// Content in the visitor's language, falling back to English (docs/05 R7). It says which language it
// returned, so a Tamil or Hindi page can mark English fallback text with lang="en" for screen readers
// and fonts. Payload's own fallback can't tell us that, so pages read each language without fallback.

export type Localized<T> = { value: T; lang: Locale }

type Node = { text?: unknown; children?: unknown; root?: unknown }

// Empty: nothing, only spaces, or rich text without a single word in it.
export function isBlank(value: unknown): boolean {
  if (value == null) return true
  if (typeof value === 'string') return value.trim() === ''
  if (typeof value !== 'object') return false
  const hasWords = (node: Node): boolean =>
    (typeof node.text === 'string' && node.text.trim() !== '') ||
    (Array.isArray(node.children) && node.children.some((c) => hasWords(c as Node))) ||
    (typeof node.root === 'object' && node.root !== null && hasWords(node.root as Node))
  return !hasWords(value as Node)
}

export function pickLocalized<T>(lang: Locale, own: T | null | undefined, english: T | null | undefined): Localized<T> | null {
  if (!isBlank(own)) return { value: own as T, lang }
  if (!isBlank(english)) return { value: english as T, lang: 'en' }
  return null
}

// "24 November 2026" in the page's language, in India's time zone.
export const formatDateIn = (lang: Locale, iso: string): string =>
  new Intl.DateTimeFormat(`${lang}-IN`, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(new Date(iso))
