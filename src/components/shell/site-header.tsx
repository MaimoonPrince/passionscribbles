import { Menu, ShoppingBag, X } from 'lucide-react'
import Link from 'next/link'

import { BagCount } from '@/components/bag/bag-count'
import { LanguageSwitch } from '@/components/shell/language-switch'
import { ThemeSwitch } from '@/components/shell/theme-switch'
import { quietButton } from '@/components/ui/button-styles'
import type { Copy } from '@/content/copy'
import type { Locale } from '@/lib/i18n'

type Props = { lang: Locale; copy: Copy; languageNames: Record<Locale, string> }

// Floating bar (docs/08 section 6.1): the name, then the two sister brands as pills (D-048). Phones show the
// name, bag and Menu, with the pills in a row underneath; the menu sheet lists the brands first.
// A ground-coloured strip fills the 12px gap above the bar, so scrolled content never shows over it.
export function SiteHeader({ lang, copy, languageNames }: Props) {
  const links = [
    ['workbooks', copy.nav.workbooks],
    ['courses', copy.nav.courses],
    ['courses?subject=drawing', copy.nav.drawing],
    ['art-and-gifts', copy.nav.gallery],
    ['student-results', copy.nav.results],
    ['about', copy.nav.about],
    ['blog', copy.nav.blog],
    ['contact', copy.nav.contact],
  ] as const
  const pill = 'inline-flex min-h-9 items-center whitespace-nowrap rounded-pill px-3.5 text-[0.8125rem] font-semibold leading-tight hover:underline md:min-h-8'
  const brands = (
    <>
      <Link href={`/${lang}/mp-tutoring-academy`} className={`${pill} bg-blue text-cream`}>
        {copy.brands.mpTutoringAcademy}
      </Link>
      <Link href={`/${lang}/modern-kannamma`} className={`${pill} bg-lilac text-ink`}>
        {copy.brands.modernKannamma}
      </Link>
    </>
  )

  return (
    <>
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-chip focus:bg-surface focus:px-4 focus:py-2"
      >
        {copy.header.skip}
      </a>
      <header className="sticky top-3 z-40 m-3 flex before:pointer-events-none before:absolute before:-inset-x-[13px] before:bottom-[calc(100%+1px)] before:h-3 before:bg-ground min-h-16 flex-wrap items-center gap-x-2 gap-y-1 py-1 rounded-card border border-line bg-surface pl-4 pr-1.5 supports-[backdrop-filter]:bg-surface/92 supports-[backdrop-filter]:backdrop-blur-md has-[details[open]]:[backdrop-filter:none] min-[421px]:pl-5 min-[421px]:pr-2 min-[1440px]:flex-nowrap min-[1440px]:gap-x-5">
        <Link
          href={`/${lang}`}
          aria-label={copy.header.home}
          className="w-min text-[1.0625rem] font-extrabold leading-[1.05] tracking-[-0.01em] min-[421px]:w-auto min-[421px]:whitespace-nowrap min-[421px]:text-xl"
        >
          Passion Scribbles
        </Link>

        <div aria-label={copy.header.brands} role="group" className="order-last flex basis-full gap-2 pb-2 md:order-none md:basis-auto md:pb-0">
          {brands}
        </div>

        <nav aria-label={copy.nav.label} className="hidden min-w-0 flex-wrap gap-x-4 gap-y-1 text-[0.9375rem] font-medium min-[1440px]:flex">
          {links.map(([slug, label]) => (
            <Link key={slug} href={`/${lang}/${slug}`} className="hover:underline">
              {label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 max-[380px]:gap-1">
          <div className="hidden min-[1440px]:block">
            <LanguageSwitch current={lang} label={copy.header.language} names={languageNames} />
          </div>
          <ThemeSwitch label={copy.header.darkTheme} />
          {/* On narrow phones the labels may wrap inside the button (Tamil runs long) and the count sits
              on the button's corner, so the header never grows wider than the screen. */}
          <Link href={`/${lang}/bag`} className={`${quietButton} relative max-[420px]:gap-1.5 max-[420px]:px-3 max-[380px]:px-2`}>
            <ShoppingBag aria-hidden className="size-[18px] shrink-0" />
            <span className="max-[420px]:max-w-[3.75rem]">{copy.header.bag}</span>
            <span className="inline-grid h-[22px] min-w-[22px] place-items-center rounded-pill border border-line bg-ground px-1.5 text-[0.8125rem] tabular-nums max-[420px]:absolute max-[420px]:-right-1 max-[420px]:-top-1">
              <BagCount label={copy.header.bagCount} />
            </span>
          </Link>

          {/* Phone menu: a <details> sheet, so it works with no JavaScript. While it is open the header drops its
              backdrop blur, because a blur would make the header (not the screen) the frame for "fixed". */}
          <details className="group min-[1440px]:hidden">
            <summary className={`${quietButton} cursor-pointer list-none max-[420px]:gap-1.5 max-[420px]:px-3 max-[380px]:px-2 [&::-webkit-details-marker]:hidden`}>
              <Menu aria-hidden className="size-[18px] shrink-0 group-open:hidden" />
              <X aria-hidden className="hidden size-[18px] shrink-0 group-open:block" />
              <span className="group-open:hidden max-[420px]:max-w-[3.75rem]">{copy.header.menu}</span>
              <span className="hidden group-open:inline max-[420px]:max-w-[3.75rem]">{copy.header.close}</span>
            </summary>
            <div className="fixed inset-x-3 bottom-3 top-[168px] overflow-y-auto rounded-card border border-line bg-surface p-6 md:top-[88px]">
              <div aria-label={copy.header.brands} role="group" className="mb-6 flex flex-wrap gap-2">
                {brands}
              </div>
              <nav aria-label={copy.nav.label} className="flex flex-col gap-4 text-2xl font-semibold">
                {links.map(([slug, label]) => (
                  <Link key={slug} href={`/${lang}/${slug}`}>
                    {label}
                  </Link>
                ))}
              </nav>
              <div className="mt-8">
                <LanguageSwitch current={lang} label={copy.header.language} names={languageNames} />
              </div>
            </div>
          </details>
        </div>
      </header>
    </>
  )
}
