import type { Copy } from '@/content/copy'

import { h2 } from './styles'
import { WordReveal } from './word-reveal'

const STICKY = [
  'in-data-[motion=full]:sticky in-data-[motion=full]:top-[96px]',
  'in-data-[motion=full]:sticky in-data-[motion=full]:top-[120px]',
  'in-data-[motion=full]:sticky in-data-[motion=full]:top-[144px]',
]

// "Here to help" (docs/05 section 6.2 item 3): the label, the heading, the founder's ~45-word
// paragraph (resolves word by word on scroll) and the three numbered reasons (pin and stack).
export function HomePromise({ copy, paragraph, reasons }: { copy: Copy; paragraph: string | null; reasons: string[] }) {
  const lines = reasons.length === 3 ? reasons : copy.home.reasons
  return (
    <section data-section className="py-16 sm:py-[88px]">
      <div className="mx-auto max-w-[1200px] px-4">
        <p className="label mb-3 text-storm">{copy.home.promiseLabel}</p>
        <h2 className={`${h2} mb-6 max-w-[16ch]`}>{copy.home.promiseHeading}</h2>
        <WordReveal
          className="mb-12 max-w-[62ch] text-[clamp(1.125rem,1.8vw,1.375rem)] font-medium"
          text={paragraph?.trim() || copy.card.toConfirm}
        />
        {/* With full motion each card pins (sticky) a little lower than the one before and the ones
            behind shrink by --p (src/lib/motion.ts stackScale); still otherwise. */}
        <ol data-reasons className="grid max-w-[880px] gap-4">
          {lines.map((text, i) => (
            <li
              key={i}
              data-reason={i}
              className={`${STICKY[i]} origin-top scale-[var(--p,1)] grid grid-cols-1 items-center gap-2 rounded-card border border-mist bg-paper-2 px-5 py-5 sm:grid-cols-[auto_1fr] sm:gap-6 sm:px-7 sm:py-6`}
            >
              <span className="text-[clamp(3rem,8vw,6rem)] font-extrabold leading-none text-steel tabular-nums" aria-hidden>
                {String(i + 1).padStart(2, '0')}
              </span>
              <p className="text-[clamp(1.125rem,1.6vw,1.375rem)] font-semibold tracking-[-0.01em]">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
