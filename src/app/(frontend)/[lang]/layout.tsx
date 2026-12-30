import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import React from 'react'

import '../globals.css'

import { BagDrawer } from '@/components/bag/bag-drawer'
import { SiteFooter } from '@/components/shell/site-footer'
import { LiteMotion } from '@/components/shell/lite-motion'
import { SiteHeader } from '@/components/shell/site-header'
import { SmoothScroll } from '@/components/shell/smooth-scroll'
import { getCopy } from '@/content/copy'
import { fontVariables } from '@/lib/fonts'
import { getPublicSettings } from '@/lib/get-public-settings'
import { isLocale, LOCALES, type Locale } from '@/lib/i18n'

type Props = { children: React.ReactNode; params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Omit<Props, 'children'>): Promise<Metadata> {
  const { lang } = await params
  if (!isLocale(lang)) return {}
  const copy = getCopy(lang)
  return {
    title: copy.meta.title,
    description: copy.meta.description,
    alternates: { languages: Object.fromEntries(LOCALES.map((l) => [l, `/${l}`])) },
  }
}

// Each language's name in its own script, for the switch.
const languageNames = Object.fromEntries(LOCALES.map((l) => [l, getCopy(l).languageName])) as Record<Locale, string>

export default async function LangLayout({ children, params }: Props) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  const copy = getCopy(lang)
  const settings = await getPublicSettings()

  return (
    // data-motion and data-theme are set by the head scripts before React hydrates, so the server and client differ there on purpose.
    <html lang={lang} className={fontVariables} suppressHydrationWarning>
      <head>
        {/* Decides Lite or full motion (D-024) and the theme (D-062) before first paint. Its script gets a CSP nonce in phase 10. */}
        <LiteMotion />
      </head>
      <body className="flex min-h-svh flex-col">
        <SiteHeader lang={lang} copy={copy} languageNames={languageNames} />
        <main id="content" className="flex-1">
          {children}
        </main>
        <SiteFooter lang={lang} copy={copy} languageNames={languageNames} settings={settings} />
        <BagDrawer lang={lang} words={{ ...copy.bag, formats: copy.product.formats, styles: copy.card.styles }} />
        <SmoothScroll />
      </body>
    </html>
  )
}
