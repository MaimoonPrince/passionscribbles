// English, Tamil and Hindi (docs/05, sections 3 and 6). Every page lives under /en, /ta or /hi.
export const LOCALES = ['en', 'ta', 'hi'] as const
export type Locale = (typeof LOCALES)[number]

export const LOCALE_COOKIE = 'lang'

export const isLocale = (value: unknown): value is Locale => LOCALES.includes(value as Locale)

// Where "/" sends a visitor: their saved choice, then their browser's languages in order, then English.
export function pickLocale(saved: string | undefined, acceptLanguage: string | null): Locale {
  if (isLocale(saved)) return saved
  const preferred = (acceptLanguage ?? '')
    .split(',')
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(';')
      const q = params.map((p) => p.trim()).find((p) => p.startsWith('q='))
      return { lang: tag.toLowerCase().split('-')[0], q: q ? Number(q.slice(2)) : 1, index }
    })
    .filter((p) => p.lang && p.q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index)
  return preferred.map((p) => p.lang).find(isLocale) ?? 'en'
}
