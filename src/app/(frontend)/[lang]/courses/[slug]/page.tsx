import { notFound } from 'next/navigation'

import { CourseBuyBox } from '@/components/product/course-buy-box'
import { Closing, Facts, Faq, Gallery, NumberedList, Teacher, TextSection } from '@/components/product/sections'
import { primaryButton } from '@/components/ui/button-styles'
import { getCopy } from '@/content/copy'
import { batchRow } from '@/lib/catalogue/buy-box'
import { courseMeta, proofItems } from '@/lib/catalogue/card'
import { getCourse, toImage } from '@/lib/catalogue/load-product'
import { isLocale } from '@/lib/i18n'
import { formatInr } from '@/lib/money'

export const dynamic = 'force-dynamic'

// The course page (docs/05 section 7.3): the workbook page's layout, with the batch picker in the buy box.
export default async function CoursePage({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang, slug } = await params
  if (!isLocale(lang)) notFound()
  const found = await getCourse(lang, slug)
  if (!found) notFound()
  const { course: c, batches } = found
  const copy = getCopy(lang)
  const proof = proofItems(c, copy)
  const workbook = typeof c.requiredWorkbook === 'object' && c.requiredWorkbook?.published ? c.requiredWorkbook : null
  const fee =
    c.feePaise == null ? copy.card.toConfirm : `${formatInr(c.feePaise)} ${c.billing === 'full-course' ? copy.product.wholeCourse : copy.product.perMonth}`

  return (
    <div className="mx-auto grid max-w-[1200px] gap-12 px-4 py-10 lg:grid-cols-[minmax(0,680px)_360px] lg:justify-between">
      <div className="grid min-w-0 gap-8 lg:col-start-1">
        {proof.length > 0 && <p className="font-semibold text-storm">{proof.join(' · ')}</p>}
        <h1 className="text-[clamp(2rem,4.5vw,3.25rem)] font-extrabold leading-[1.05] tracking-[-0.02em] text-slate [&:lang(hi)]:tracking-normal [&:lang(ta)]:tracking-normal">{c.title}</h1>
        <Facts items={courseMeta(c, batches[0] ?? null, lang, copy)} />
        <Gallery label={copy.product.gallery} images={[toImage(c.cover)]} coverLabel={copy.card.coursePhoto} pageLabel={copy.product.samplePage} emptySlots={1} />
      </div>

      <aside className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <div className="lg:sticky lg:top-24">
          <CourseBuyBox
            fee={fee}
            feeNote={c.feePaise != null && !c.feeConfirmed ? copy.card.toConfirm : null}
            workbookLine={workbook ? copy.product.compulsoryWorkbook.replace('{title}', workbook.title) : null}
            rows={batches.map((b) => batchRow(b, lang, copy))}
            promises={(c.promises ?? []).map((p) => p.text)}
            words={{ ...copy.product, toConfirm: copy.card.toConfirm, noBatch: copy.card.noBatch }}
          />
        </div>
      </aside>

      <div className="grid min-w-0 gap-12 lg:col-start-1">
        <NumberedList title={copy.product.learnTitle} items={(c.learn ?? []).map((i) => i.text)} empty={copy.card.toConfirm} />
        <TextSection title={copy.product.whoForTitle} text={c.whoFor} empty={copy.card.toConfirm} />
        <Teacher lang={lang} label={copy.product.teacherLabel} roles={copy.product.teacherRoles} readStory={copy.product.readStory} portraitLabel={copy.placeholder.portrait} />
        <Faq title={copy.product.faqTitle} items={c.faq ?? []} />
        <Closing title={c.title}>
          <button type="button" disabled className={`${primaryButton} disabled:cursor-not-allowed disabled:opacity-60`}>
            {copy.product.addToBag}
          </button>
        </Closing>
      </div>
    </div>
  )
}
