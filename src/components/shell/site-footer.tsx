import Link from 'next/link'

import { LanguageSwitch } from '@/components/shell/language-switch'
import type { Copy } from '@/content/copy'
import type { Locale } from '@/lib/i18n'
import type { PublicSettings } from '@/lib/settings'

type Props = { lang: Locale; copy: Copy; languageNames: Record<Locale, string>; settings: PublicSettings }

type Item = { label: string; href: string; external?: boolean }

// Footer on night (docs/05 section 6.2, item 12). Social links appear only once Settings has them.
export function SiteFooter({ lang, copy, languageNames, settings }: Props) {
  const p = (slug: string) => `/${lang}/${slug}`
  const follow: Item[] = []
  if (settings.instagramUrl) follow.push({ label: copy.footer.instagram, href: settings.instagramUrl, external: true })
  if (settings.youtubeUrl) follow.push({ label: copy.footer.youtube, href: settings.youtubeUrl, external: true })
  if (settings.whatsappNumber) {
    follow.push({ label: copy.footer.whatsapp, href: `https://wa.me/${settings.whatsappNumber}`, external: true })
  }

  const groups: [string, Item[]][] = [
    [copy.footer.shop, [{ label: copy.nav.workbooks, href: p('workbooks') }, { label: copy.nav.courses, href: p('courses') }, { label: copy.nav.gallery, href: p('art-and-gifts') }]],
    [
      copy.footer.learn,
      [
        { label: copy.nav.results, href: p('student-results') },
        { label: copy.nav.blog, href: p('blog') },
        { label: copy.nav.about, href: p('about') },
      ],
    ],
    [
      copy.footer.help,
      [
        { label: copy.nav.contact, href: p('contact') },
        { label: copy.footer.findOrder, href: p('orders/find') },
        { label: copy.footer.shipping, href: p('shipping') },
        { label: copy.footer.refunds, href: p('refunds') },
        { label: copy.footer.privacy, href: p('privacy') },
        { label: copy.footer.terms, href: p('terms') },
      ],
    ],
    [copy.footer.follow, follow],
  ]

  return (
    <footer className="bg-night pb-8 pt-16 text-cream">
      <div className="mx-auto max-w-[1200px] px-4">
        <div className="grid grid-cols-2 gap-7 md:grid-cols-4">
          {groups
            .filter(([, items]) => items.length > 0)
            .map(([heading, items]) => (
              <div key={heading}>
                <h2 className="label mb-3">{heading}</h2>
                <ul className="grid gap-2">
                  {items.map((item) => (
                    <li key={item.href}>
                      {item.external ? (
                        <a href={item.href} rel="noopener noreferrer" target="_blank" className="hover:underline">
                          {item.label}
                        </a>
                      ) : (
                        <Link href={item.href} className="hover:underline">
                          {item.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-cream/30 pt-6">
          <div>
            <p className="label mb-1.5">{copy.footer.alsoFrom}</p>
            <Link href={p('mp-tutoring-academy')} className="mr-5 inline-block whitespace-nowrap underline underline-offset-[3px]">
              {copy.brands.mpTutoringAcademy}
            </Link>
            <Link href={p('modern-kannamma')} className="inline-block whitespace-nowrap underline underline-offset-[3px]">
              {copy.brands.modernKannamma}
            </Link>
          </div>
          <LanguageSwitch current={lang} label={copy.header.language} names={languageNames} tone="dark" />
        </div>
        <p className="mt-6 text-[0.8125rem]">{copy.footer.copyright.replace('{year}', String(new Date().getFullYear()))}</p>
      </div>
    </footer>
  )
}
