import { primaryButton } from '@/components/ui/button-styles'
import type { Copy } from '@/content/copy'

import { wrap } from './styles'

// 10 · Free practice sheet (docs/05 6.2): only when a PDF is uploaded in admin. Sending it (with a
// consent line and spam protection) arrives in R7; until then the button is disabled and says so.
export function FreeSheet({ copy, hasSheet }: { copy: Copy; hasSheet: boolean }) {
  if (!hasSheet) return null
  return (
    <section data-section className="py-10">
      <div className={wrap}>
        <form className="ruled grid gap-4 rounded-card border border-line bg-surface p-6 sm:p-10">
          <h2 className="text-[clamp(1.5rem,3vw,2.25rem)] font-extrabold text-fg">{copy.home.freeSheetHeading}</h2>
          <label className="grid max-w-[420px] gap-2">
            <span className="label text-fg-2">{copy.home.freeSheetField}</span>
            <input type="text" disabled className="min-h-12 rounded-chip border border-line bg-ground px-4" />
          </label>
          <div>
            <button type="submit" disabled className={`${primaryButton} disabled:cursor-not-allowed disabled:opacity-60`}>
              {copy.home.freeSheetButton}
            </button>
            <p className="mt-2 text-sm text-fg-2">{copy.home.freeSheetSoon}</p>
          </div>
        </form>
      </div>
    </section>
  )
}
