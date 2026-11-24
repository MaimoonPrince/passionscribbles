import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { h2, section, wrap } from '@/components/home/styles'
import { getCopy } from '@/content/copy'
import { formatDateIn } from '@/lib/content/localize'
import { getPosts } from '@/lib/content/posts'
import { isLocale } from '@/lib/i18n'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params
  return isLocale(lang) ? { title: `${getCopy(lang).blog.title} · Passion Scribbles` } : {}
}

// The blog list (docs/05 6.3): published posts from admin → Blog, newest first.
export default async function BlogPage({ params }: Props) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  const copy = getCopy(lang)
  const posts = await getPosts(lang)

  return (
    <section className={section}>
      <div className={wrap}>
        <h1 className={`${h2} mb-10`}>{copy.blog.title}</h1>
        {!posts.length && <p className="text-storm">{copy.blog.empty}</p>}
        <ul className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((p) => (
            <li key={p.slug}>
              <Link href={`/${lang}/blog/${p.slug}`} className="group grid gap-3">
                {p.cover && (
                  <div className="relative aspect-[16/9] overflow-hidden rounded-card">
                    <Image src={p.cover.url} alt={p.cover.alt} fill sizes="(min-width: 1024px) 380px, (min-width: 768px) 50vw, 100vw" className="object-cover" />
                  </div>
                )}
                <p className="text-sm text-storm">{formatDateIn(lang, p.publishedAt)}</p>
                <h2 lang={p.title.lang === lang ? undefined : p.title.lang} className="text-xl font-semibold group-hover:underline">
                  {p.title.value}
                </h2>
                {p.excerpt && (
                  <p lang={p.excerpt.lang === lang ? undefined : p.excerpt.lang} className="text-storm">
                    {p.excerpt.value}
                  </p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
