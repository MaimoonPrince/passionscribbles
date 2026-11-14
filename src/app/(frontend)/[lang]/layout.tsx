import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import React from 'react'

import '../globals.css'

import { getCopy } from '@/content/copy'
import { fontVariables } from '@/lib/fonts'
import { isLocale, LOCALES } from '@/lib/i18n'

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

export default async function LangLayout({ children, params }: Props) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()

  return (
    <html lang={lang} className={fontVariables}>
      <body>
        <main id="content" className="mx-auto max-w-3xl px-4 py-10">
          {children}
        </main>
      </body>
    </html>
  )
}
