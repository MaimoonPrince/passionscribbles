import type { StaticImageData } from 'next/image'

import type { Copy } from '@/content/copy'

import artIsMyVoice from './art/art-is-my-voice.webp'
import artistOfYourLife from './art/artist-of-your-life.webp'
import bride from './art/bride.webp'
import butterflySunflower from './art/butterfly-sunflower.webp'
import faith from './art/faith.webp'
import frameDelight from './art/frame-delight.webp'
import frameGlory from './art/frame-glory.webp'
import frameImpossible from './art/frame-impossible.webp'
import frameRefuge from './art/frame-refuge.webp'
import frameWarrior from './art/frame-warrior.webp'
import freshBeginning from './art/fresh-beginning.webp'
import goodTeacher from './art/good-teacher.webp'
import heartFlowers from './art/heart-flowers.webp'
import heartsPath from './art/hearts-path.webp'
import hope from './art/hope.webp'
import loveNature from './art/love-nature.webp'
import lovebirds from './art/lovebirds.webp'
import potential from './art/potential.webp'
import pray from './art/pray.webp'
import serenity from './art/serenity.webp'
import sunflowers from './art/sunflowers.webp'
import swan from './art/swan.webp'
import trust from './art/trust.webp'
import yourValue from './art/your-value.webp'

export type PieceKey = keyof Copy['gallery']['pieces']
type Group = keyof Copy['gallery']['groups']

// Maimoon's own work, shown without prices (D-065). The pictures are made by scripts/gallery;
// titles are in the copy files. Photos of children and customers never go here, they belong in storage.
export const GALLERY: Record<Group, [PieceKey, StaticImageData][]> = {
  paintings: [
    ['lovebirds', lovebirds],
    ['swan', swan],
    ['artistOfYourLife', artistOfYourLife],
    ['sunflowers', sunflowers],
    ['butterflySunflower', butterflySunflower],
    ['heartFlowers', heartFlowers],
    ['bride', bride],
    ['freshBeginning', freshBeginning],
    ['yourValue', yourValue],
    ['heartsPath', heartsPath],
  ],
  lettering: [
    ['artIsMyVoice', artIsMyVoice],
    ['goodTeacher', goodTeacher],
    ['hope', hope],
    ['potential', potential],
    ['loveNature', loveNature],
    ['pray', pray],
    ['faith', faith],
    ['trust', trust],
    ['serenity', serenity],
  ],
  framed: [
    ['refuge', frameRefuge],
    ['warrior', frameWarrior],
    ['impossible', frameImpossible],
    ['glory', frameGlory],
    ['delight', frameDelight],
  ],
}
