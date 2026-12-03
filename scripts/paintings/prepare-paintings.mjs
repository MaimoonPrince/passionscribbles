// Prepares the public-domain paintings for the Drawing board (docs/08 section 9).
//
//   node scripts/paintings/prepare-paintings.mjs <source-dir> <out-dir>
//
// The sources are the museums' own open-access images (see SOURCES below). Each is cropped to the
// board's 4:3 shape around its subject and saved as a 480 × 360 WebP (the board reads it at 320 × 240).
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import sharp from 'sharp'

export const SOURCES = [
  {
    id: 'wheat-field',
    title: 'Wheat Field with Cypresses',
    artist: 'Vincent van Gogh',
    date: '1889',
    museum: 'The Metropolitan Museum of Art, New York',
    source: 'https://www.metmuseum.org/art/collection/search/436535',
    licence: 'Public domain (The Met Open Access, CC0)',
    // fraction of the (trimmed) image to keep: left, top, width; height follows from 4:3
    crop: { left: 0, top: 0.03, width: 1 },
    trim: true,
  },
  {
    id: 'self-portrait',
    title: 'Self-Portrait with a Straw Hat',
    artist: 'Vincent van Gogh',
    date: '1887',
    museum: 'The Metropolitan Museum of Art, New York',
    source: 'https://www.metmuseum.org/art/collection/search/436532',
    licence: 'Public domain (The Met Open Access, CC0)',
    crop: { left: 0, top: 0.19, width: 1 },
  },
  {
    id: 'milkmaid',
    title: 'The Milkmaid',
    artist: 'Johannes Vermeer',
    date: 'about 1660',
    museum: 'Rijksmuseum, Amsterdam',
    source: 'https://id.rijksmuseum.nl/200108369',
    licence: 'Public domain (Rijksmuseum, CC0)',
    crop: { left: 0, top: 0.06, width: 1 },
  },
  {
    id: 'great-wave',
    title: 'The Great Wave off Kanagawa',
    artist: 'Katsushika Hokusai',
    date: 'about 1830–32',
    museum: 'The Metropolitan Museum of Art, New York',
    source: 'https://www.metmuseum.org/art/collection/search/45434',
    licence: 'Public domain (The Met Open Access, CC0)',
    crop: { left: 0.02, top: 0, width: 0.9 },
  },
]

const [srcDir, outDir] = process.argv.slice(2)
if (srcDir && outDir) {
  mkdirSync(outDir, { recursive: true })
  for (const p of SOURCES) {
    let img = sharp(join(srcDir, `${p.id}.jpg`))
    if (p.trim) img = sharp(await img.trim({ threshold: 40 }).toBuffer())
    const { width, height } = await img.metadata()
    const w = Math.round(p.crop.width * width)
    let h = Math.round((w * 3) / 4)
    let left = Math.round(p.crop.left * width)
    let top = Math.round(p.crop.top * height)
    if (h > height) {
      h = height
      top = 0
    }
    top = Math.min(top, height - h)
    const cw = Math.min(w, Math.round((h * 4) / 3))
    left = Math.min(left, width - cw)
    await img.extract({ left, top, width: cw, height: h }).resize(480, 360).webp({ quality: 82, effort: 6 }).toFile(join(outDir, `${p.id}.webp`))
    console.log(p.id, { width, height, left, top, cw, h })
  }
  writeFileSync(join(outDir, 'credits.json'), JSON.stringify(SOURCES.map(({ crop: _crop, trim: _trim, ...rest }) => rest), null, 2))
}
