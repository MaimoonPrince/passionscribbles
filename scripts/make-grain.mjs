// Makes public/grain.webp: one 256×256 monochrome noise tile for the paper grain (docs/05, section 2.2).
// Run once with `node scripts/make-grain.mjs`; the output is committed. Deterministic (seeded), so
// running it again produces the same file.
import { writeFile } from 'node:fs/promises'

import sharp from 'sharp'

const SIZE = 256
const MAX_BYTES = 6 * 1024

// Small seeded PRNG (mulberry32) so the tile never changes between runs.
let seed = 20261114
const random = () => {
  seed |= 0
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

// Light speckle around a pale value: shown at 5% opacity with multiply, so only the variation matters.
const pixels = Buffer.alloc(SIZE * SIZE)
for (let i = 0; i < pixels.length; i++) {
  const n = (random() + random() + random()) / 3 // softer, bell-shaped noise
  pixels[i] = Math.round(176 + n * 79) // 176–255
}

const webp = await sharp(pixels, { raw: { width: SIZE, height: SIZE, channels: 1 } })
  .webp({ quality: 18, effort: 6 })
  .toBuffer()

if (webp.length > MAX_BYTES) throw new Error(`grain.webp is ${webp.length} bytes; the budget is ${MAX_BYTES}`)
await writeFile('public/grain.webp', webp)
console.log(`public/grain.webp written: ${webp.length} bytes`)
