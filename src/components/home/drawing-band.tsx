import { PaintingBoard } from '@/components/home/painting-board'
import type { Copy } from '@/content/copy'

import { h2, section, wrap } from './styles'

const STEP_COLOURS = ['bg-sun', 'bg-mint', 'bg-blush']

// The lilac Drawing band (docs/08 section 6.6): drawing classes in three steps, and the painting board.
// Ink on lilac in both themes. The steps are samples until the founder's course outline exists.
export function DrawingBand({ copy }: { copy: Copy }) {
  const w = copy.drawing
  return (
    <section id="drawing" data-section className={`${section} mx-3 rounded-card bg-lilac text-ink`}>
      <div className={`${wrap} grid items-center gap-[clamp(28px,5vw,64px)] lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]`}>
        <div>
          <h2 className={`${h2} !text-ink`}>{w.heading}</h2>
          <p className="mt-4 max-w-[52ch] text-lg">{w.intro}</p>
          <ol className="mt-6 grid gap-3">
            {w.steps.map((s, i) => (
              <li key={s} className="flex items-center gap-3 rounded-chip bg-paper/70 px-4 py-3.5">
                <span aria-hidden className={`grid size-8 shrink-0 place-items-center rounded-pill font-extrabold ${STEP_COLOURS[i % 3]}`}>
                  {i + 1}
                </span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-[0.8125rem] font-semibold text-ink-2">{copy.card.toConfirm}</p>
        </div>
        <PaintingBoard words={w} />
      </div>
    </section>
  )
}
