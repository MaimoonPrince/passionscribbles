import Image from 'next/image'

import type { Copy } from '@/content/copy'

import { SectionHeading } from './accents'
import { ClipsPlayer } from './clips-player'
import { section, wrap } from './styles'

const CLIPS = ['wisdom', 'awesome', 'road', 'brush'] as const

// Maimoon writing (D-069): four short silent clips cut by scripts/clips. The picture is the finished
// writing; its clip loads and plays over it only with full motion and only in view (clips-player.tsx).
export function Clips({ copy }: { copy: Copy }) {
  return (
    <section data-section className={section}>
      <div className={wrap}>
        <SectionHeading className="mb-4">{copy.clips.heading}</SectionHeading>
        <p className="mb-8 text-lg text-fg-2">{copy.clips.line}</p>
        <ul data-clips className="-mx-4 flex snap-x gap-4 overflow-x-auto scroll-px-4 px-4 pb-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 lg:grid-cols-4">
          {CLIPS.map((name) => (
            <li key={name} className="relative aspect-[4/3] w-[80%] shrink-0 snap-start overflow-hidden rounded-card bg-paper shadow-card sm:w-auto">
              <Image src={`/clips/${name}.webp`} alt={copy.clips[name]} fill unoptimized loading="lazy" className="object-cover" />
              <video data-src={`/clips/${name}.mp4`} aria-hidden muted playsInline preload="none" disablePictureInPicture className="absolute inset-0 size-full object-cover opacity-0 data-on:opacity-100" />
            </li>
          ))}
        </ul>
      </div>
      <ClipsPlayer />
    </section>
  )
}
