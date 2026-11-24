import { RichText } from '@payloadcms/richtext-lexical/react'
import { ArrowLeft } from 'lucide-react'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { getCopy } from '@/content/copy'
import { formatDateIn } from '@/lib/content/localize'
import { getPost } from '@/lib/content/posts'
import { isLocale } from '@/lib/i18n'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ lang: string; slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params
  if (!isLocale(lang)) return {}
  const post = await getPost(lang, slug)
  return post ? { title: `${post.title.value} · Passion Scribbles`, description: post.excerpt?.value } : {}
}

// One blog post (docs/05 6.3). English fallback text is marked lang="en" on a Tamil or Hindi page.
export default async function PostPage({ params }: Props) {
  const { lang, slug } = await params
  if (!isLocale(lang)) notFound()
  const post = await getPost(lang, slug)
  if (!post) notFound()
  const copy = getCopy(lang)
  const other = (l: string) => (l === lang ? undefined : l)

  return (
    <article className="mx-auto max-w-[760px] px-4 py-12">
      <Link href={`/${lang}/blog`} className="mb-8 inline-flex items-center gap-2 font-semibold underline-offset-4 hover:underline">
        <ArrowLeft aria-hidden className="size-[18px]" />
        {copy.blog.back}
      </Link>
      <p className="mb-2 text-sm text-storm">{formatDateIn(lang, post.publishedAt)}</p>
      <h1 lang={other(post.title.lang)} className="mb-8 text-[clamp(2rem,4.5vw,3.25rem)] font-extrabold leading-[1.05] text-slate">
        {post.title.value}
      </h1>
      {post.cover && (
        <div className="relative mb-8 aspect-[16/9] overflow-hidden rounded-card">
          <Image src={post.cover.url} alt={post.cover.alt} fill priority sizes="(min-width: 768px) 760px, 100vw" className="object-cover" />
        </div>
      )}
      {post.body && (
        <div lang={other(post.body.lang)} className="rich">
          <RichText data={post.body.value} />
        </div>
      )}
    </article>
  )
}
