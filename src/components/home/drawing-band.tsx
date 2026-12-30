import { PaintingBoard } from '@/components/home/painting-board'
import type { Copy } from '@/content/copy'

import { Accent } from './accents'
import { h2, section, wrap } from './styles'

// The lilac Drawing band (docs/08 section 6.6): drawing classes and the painting board. Ink on
// lilac in both themes. The three course steps come back with the founder's outline (D-064).
export function DrawingBand({ copy }: { copy: Copy }) {
  const w = copy.drawing
  return (
    <section id="drawing" data-section className={`${section} relative mx-3 mt-16 rounded-card bg-lilac text-ink sm:mt-28`}>
      <Accent name="sunflowers" className="absolute bottom-full right-[6%] w-[clamp(170px,24vw,300px)]" />
      <div className={`${wrap} grid items-center gap-[clamp(28px,5vw,64px)] lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]`}>
        <div>
          <h2 className={`${h2} !text-ink`}>{w.heading}</h2>
          <p className="mt-4 max-w-[52ch] text-lg">{w.intro}</p>
        </div>
        <PaintingBoard words={w} />
      </div>
    </section>
  )
}
