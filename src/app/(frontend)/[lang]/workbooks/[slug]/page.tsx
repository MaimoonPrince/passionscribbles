import { notFound } from 'next/navigation'

import { Closing, Facts, Faq, Gallery, NumberedList, Teacher, TextSection } from '@/components/product/sections'
import { WorkbookBuyBox } from '@/components/product/workbook-buy-box'
import { primaryButton } from '@/components/ui/button-styles'
import { getCopy } from '@/content/copy'
import { proofItems, workbookMeta } from '@/lib/catalogue/card'
import { getWorkbook, toImage } from '@/lib/catalogue/load-product'
import { isLocale } from '@/lib/i18n'

export const dynamic = 'force-dynamic'

// The workbook page (docs/05 section 7.3). Phones: content, buy box under the gallery, more content.
// From 1024px: content on the left (max 680px), the buy box sticky on the right (360px).
export default async function WorkbookPage({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang, slug } = await params
  if (!isLocale(lang)) notFound()
  const w = await getWorkbook(lang, slug)
  if (!w) notFound()
  const copy = getCopy(lang)
  const proof = proofItems(w, copy)
  const cover = toImage(w.cover)
  const pages = (w.samplePages ?? []).map(toImage)

  return (
    <div className="mx-auto grid max-w-[1200px] gap-12 px-4 py-10 lg:grid-cols-[minmax(0,680px)_360px] lg:justify-between">
      <div className="grid min-w-0 gap-8 lg:col-start-1">
        {proof.length > 0 && <p className="font-semibold text-storm">{proof.join(' · ')}</p>}
        <h1 className="text-[clamp(2rem,4.5vw,3.25rem)] font-extrabold leading-[1.05] tracking-[-0.02em] text-slate [&:lang(hi)]:tracking-normal [&:lang(ta)]:tracking-normal">{w.title}</h1>
        <Facts items={workbookMeta(w, copy)} />
        <Gallery label={copy.product.gallery} images={[cover, ...pages]} coverLabel={copy.placeholder.workbookCover} pageLabel={copy.product.samplePage} />
      </div>

      <aside className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <div className="lg:sticky lg:top-24">
          <WorkbookBuyBox
            variants={w.variants.map((v) => ({ id: v.id ?? v.sku, format: v.format, style: v.style ?? null, pricePaise: v.pricePaise, confirmed: Boolean(v.confirmed) }))}
            outOfStock={Boolean(w.outOfStock)}
            cover={cover}
            promises={(w.promises ?? []).map((p) => p.text)}
            bagHref={`/${lang}/bag`}
            words={{ ...copy.product, toConfirm: copy.card.toConfirm, backSoon: copy.card.backSoon, coverLabel: copy.placeholder.workbookCover, styles: copy.card.styles }}
          />
        </div>
      </aside>

      <div className="grid min-w-0 gap-12 lg:col-start-1">
        <NumberedList title={copy.product.insideTitle} items={(w.inside ?? []).map((i) => i.text)} empty={copy.card.toConfirm} />
        <TextSection title={copy.product.whoForTitle} text={w.whoFor} empty={copy.card.toConfirm} />
        <Teacher lang={lang} label={copy.product.teacherLabel} roles={copy.product.teacherRoles} readStory={copy.product.readStory} portraitLabel={copy.placeholder.portrait} />
        <Faq title={copy.product.faqTitle} items={w.faq ?? []} />
        <Closing title={w.title}>
          {/* Back up to the buy box: the format and style are chosen there. */}
          <a href="#buy-box" className={primaryButton}>
            {copy.product.chooseFormat}
          </a>
        </Closing>
      </div>
    </div>
  )
}
