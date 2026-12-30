import Image from 'next/image'
import type { ReactNode } from 'react'

import { h2 } from './styles'

// Accents cut out of Maimoon's own paintings and pen strokes by scripts/accents (D-063). Decoration only:
// hidden from screen readers, loaded when near the screen, and still.
const SIZE = { lovebirds: [640, 729], sunflowers: [520, 364], 'heart-flowers': [440, 435], sprig: [480, 343] } as const

export function Accent({ name, className }: { name: keyof typeof SIZE; className: string }) {
  const [width, height] = SIZE[name]
  return <Image src={`/accents/${name}.webp`} alt="" width={width} height={height} unoptimized loading="lazy" className={`pointer-events-none h-auto select-none ${className}`} />
}

// A section heading with the long tail of her own "Scribbles" as its underline (.swash in globals.css).
export function SectionHeading({ children, as: Tag = 'h2', swash = 'bg-coral', className = '' }: { children: ReactNode; as?: 'h1' | 'h2'; swash?: string; className?: string }) {
  return (
    <div className={className}>
      <Tag className={h2}>{children}</Tag>
      <span aria-hidden className={`swash mt-3 ${swash}`} />
    </div>
  )
}
