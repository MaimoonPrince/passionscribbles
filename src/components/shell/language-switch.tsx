'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { LOCALES, type Locale } from '@/lib/i18n'

// EN · த · हि. Keeps the visitor on the same page in the other language; proxy.ts saves the choice.
const SHORT: Record<Locale, string> = { en: 'EN', ta: 'த', hi: 'हि' }

type Props = { current: Locale; label: string; names: Record<Locale, string>; tone?: 'light' | 'dark' }

export function LanguageSwitch({ current, label, names, tone = 'light' }: Props) {
  const pathname = usePathname() ?? `/${current}`
  const rest = pathname.split('/').slice(2).join('/')
  const frame = tone === 'light' ? 'border-mist bg-paper' : 'border-mist/40 bg-storm'
  const active = tone === 'light' ? 'bg-slate text-paper' : 'bg-paper text-ink'

  return (
    <nav aria-label={label} className={`inline-flex rounded-pill border p-[3px] ${frame}`}>
      {LOCALES.map((locale) => (
        <Link
          key={locale}
          href={`/${locale}${rest ? `/${rest}` : ''}`}
          lang={locale}
          hrefLang={locale}
          aria-label={names[locale]}
          aria-current={locale === current ? 'true' : undefined}
          className={`grid h-[34px] min-w-9 place-items-center rounded-pill px-2 text-sm font-semibold ${locale === current ? active : ''}`}
        >
          {SHORT[locale]}
        </Link>
      ))}
    </nav>
  )
}
