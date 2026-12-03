// Builds the hero lettering assets from Maimoon's Procreate screen recording (docs/08 section 7).
// Run once on a computer with ffmpeg on the PATH; never in the browser.
//
//   node scripts/lettering/build-lettering.mjs <video.mp4> <out-dir> [endSeconds]
//
// Writes:
//   lettering.webp        lossless RGB: R = ink coverage (alpha), G = reveal order (1..255, 0 = no ink)
//   lettering-still.webp  the finished lettering in cream on transparency (the static picture, LCP)
//   lettering.json        size and a few numbers for the page
//
// How the reveal order is found: every frame is compared with the last; for each ink pixel we keep the
// frame where its FINAL dark run began, so strokes that were undone don't count. Frames where a large
// share of the ink suddenly turns light (a menu sliding over the canvas, a clear) are skipped.
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import sharp from 'sharp'

import { createRunTracker, findCanvas, inkAlpha, orderByte, revealTimes, trimBox } from './time-map.mjs'

const [video, outDir, endArg] = process.argv.slice(2)
if (!video || !outDir) {
  console.error('usage: node scripts/lettering/build-lettering.mjs <video.mp4> <out-dir> [endSeconds]')
  process.exit(1)
}
const END = Number(endArg ?? 61) // last clean moment, before menus or Control Centre appear
const FPS = 12
const WORK_W = 1200 // width the frames are analysed at
const OUT_W = 1600 // width of the written assets
const DARK = 95 // luminance below this is ink (paper is about 228, the drop shadow about 160)
mkdirSync(outDir, { recursive: true })

const run = (args, opts = {}) =>
  new Promise((resolve, reject) => {
    const p = spawn('ffmpeg', ['-v', 'error', ...args], { stdio: ['ignore', 'pipe', 'inherit'], ...opts })
    const chunks = []
    p.stdout.on('data', (c) => (opts.onData ? opts.onData(c) : chunks.push(c)))
    p.on('close', (code) => (code === 0 ? resolve(Buffer.concat(chunks)) : reject(new Error(`ffmpeg exited ${code}`))))
  })

// 1. The final frame, full size, to find the canvas (the large bright rectangle).
const finalPng = await run(['-ss', String(END), '-i', video, '-frames:v', '1', '-f', 'image2pipe', '-vcodec', 'png', '-'])
const fin = await sharp(finalPng).greyscale().raw().toBuffer({ resolveWithObject: true })
const FW = fin.info.width
const FH = fin.info.height
const crop = findCanvas(fin.data, FW, FH)
if (!crop) throw new Error('no bright canvas found in the last frame')
console.log('canvas', crop)

// 2. Stream every frame (cropped, grey, WORK_W wide) and record when each pixel's final dark run began.
const WW = WORK_W
const WH = Math.round((crop.h / crop.w) * WW / 2) * 2
const N = WW * WH
const tracker = createRunTracker(N, DARK)
let pending = Buffer.alloc(0)
await run(
  ['-t', String(END), '-i', video, '-vf', `crop=${crop.w}:${crop.h}:${crop.x}:${crop.y},scale=${WW}:${WH},fps=${FPS},format=gray`, '-f', 'rawvideo', '-'],
  {
    onData: (c) => {
      pending = Buffer.concat([pending, c])
      while (pending.length >= N) {
        tracker.take(pending.subarray(0, N))
        pending = pending.subarray(N)
      }
    },
  },
)
console.log(`frames ${tracker.frames}, skipped as covered ${tracker.skipped}`)

// 3. Ink coverage at full output size, from the final frame.
const OW = OUT_W
const OH = Math.round((crop.h / crop.w) * OW)
const finalGrey = await sharp(finalPng).extract({ left: crop.x, top: crop.y, width: crop.w, height: crop.h }).resize(OW, OH).greyscale().raw().toBuffer()
const alpha = new Uint8Array(OW * OH)
for (let i = 0; i < alpha.length; i++) alpha[i] = inkAlpha(finalGrey[i])

// 4. Reveal order: dark-run start per work pixel, equalised so ink appears at an even pace while
// keeping her order, then scaled up to the output size; edge pixels take their nearest stroke's time.
const t = revealTimes(tracker, WW, WH)
const order = new Uint8Array(OW * OH)
for (let y = 0; y < OH; y++)
  for (let x = 0; x < OW; x++) {
    const o = y * OW + x
    if (!alpha[o]) continue
    const v = t[Math.min(WH - 1, Math.floor((y / OH) * WH)) * WW + Math.min(WW - 1, Math.floor((x / OW) * WW))]
    order[o] = orderByte(v)
  }

// 5. Trim to the lettering with a margin, and write the files.
const box = trimBox(alpha, OW, OH)
if (!box) throw new Error('no ink found')
const { x: minX, y: minY, w: TW, h: TH } = box
const rgb = Buffer.alloc(TW * TH * 3)
const still = Buffer.alloc(TW * TH * 4)
for (let y = 0; y < TH; y++)
  for (let x = 0; x < TW; x++) {
    const s = (y + minY) * OW + (x + minX)
    const d = y * TW + x
    rgb[d * 3] = alpha[s]
    rgb[d * 3 + 1] = order[s]
    still[d * 4] = 0xff
    still[d * 4 + 1] = 0xf7
    still[d * 4 + 2] = 0xec
    still[d * 4 + 3] = alpha[s]
  }
await sharp(rgb, { raw: { width: TW, height: TH, channels: 3 } }).webp({ lossless: true, effort: 6 }).toFile(join(outDir, 'lettering.webp'))
await sharp(still, { raw: { width: TW, height: TH, channels: 4 } }).webp({ quality: 88, alphaQuality: 90, effort: 6 }).toFile(join(outDir, 'lettering-still.webp'))
writeFileSync(join(outDir, 'lettering.json'), JSON.stringify({ width: TW, height: TH, inkPixels: tracker.isDark.reduce((a, d) => a + d, 0), frames: tracker.frames, skipped: tracker.skipped }, null, 2))
console.log('written', { width: TW, height: TH })
