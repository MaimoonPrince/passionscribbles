import type { StaticImageData } from 'next/image'

import type { Copy } from '@/content/copy'
import type { HeroItem } from '@/lib/content/hero-columns'

import artIsMyVoice from './art/art-is-my-voice.webp'
import artistOfYourLife from './art/artist-of-your-life.webp'
import brushWords from './art/brush-words.webp'
import goodTeacher from './art/good-teacher.webp'
import heartFlowers from './art/heart-flowers.webp'
import hope from './art/hope.webp'
import loveBirds from './art/love-birds.webp'
import loveNature from './art/love-nature.webp'
import patterns from './art/patterns.webp'
import potential from './art/potential.webp'
import sunflowers from './art/sunflowers.webp'
import swan from './art/swan.webp'

type Art = [keyof Copy['heroColumns']['art'], StaticImageData]

const HANDWRITING: Art[] = [['goodTeacher', goodTeacher], ['artIsMyVoice', artIsMyVoice], ['brushWords', brushWords], ['hope', hope], ['loveNature', loveNature], ['potential', potential]]
const DRAWINGS: Art[] = [['loveBirds', loveBirds], ['swan', swan], ['artistOfYourLife', artistOfYourLife], ['sunflowers', sunflowers], ['heartFlowers', heartFlowers], ['patterns', patterns]]

// Maimoon's own lettering and drawings (D-061; cut by scripts/hero/build-hero-art.py), shown in the
// hero's columns until admin → Home page has at least four pictures for that column.
export const ownArt = (side: 'handwriting' | 'drawings', copy: Copy): HeroItem[] =>
  (side === 'handwriting' ? HANDWRITING : DRAWINGS).map(([key, url]) => ({
    id: key,
    url,
    alt: copy.heroColumns.art[key],
    label: side === 'handwriting' ? 'handwriting' : 'drawing',
    byMaimoon: true,
  }))
