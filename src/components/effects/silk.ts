import type { Lettering } from '@/components/effects/lettering'
import { pixelRatio, type Level } from '@/lib/effects/governor'
import type { Effect, Loop } from '@/lib/effects/loop'
import { flowAngle, penBuckets, penPoint, silkCaps } from '@/lib/effects/silk-math'

// Silk threads in the hero (docs/08 section 8; D-047): our own Canvas 2D take on that feel. Thin threads
// in the palette colours, added with "lighter" so crossings glow. While the lettering writes, threads
// trail from the pen tip; for a few seconds after, a gentle drift rises from the ink; the pointer draws
// threads mirrored around the lettering. Everything fades; the live count is capped by the governor.

type Thread = { x: number; y: number; px: number; py: number; vx: number; vy: number; life: number; max: number; colour: string; mirror: number }

const PALETTE = ['sun', 'coral', 'blue', 'mint', 'lilac']

export function createSilk(hero: HTMLElement, stage: HTMLElement, lettering: Lettering, loop: Loop): Effect & { resize: () => void } {
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.className = 'pointer-events-none absolute inset-0 size-full'
  hero.prepend(canvas) // first, so the lettering and buttons stack above it
  const ctx = canvas.getContext('2d')!
  const css = getComputedStyle(document.documentElement)
  const colours = PALETTE.map((name) => css.getPropertyValue(`--color-${name}`).trim()).filter(Boolean)

  // pen-tip points: the lettering's ink grouped by reveal order, from a quarter-size copy
  const img = lettering.image
  const sw = Math.round(img.naturalWidth / 4)
  const sh = Math.round(img.naturalHeight / 4)
  const small = document.createElement('canvas')
  small.width = sw
  small.height = sh
  const sctx = small.getContext('2d', { willReadFrequently: true })!
  sctx.drawImage(img, 0, 0, sw, sh)
  const buckets = penBuckets(sctx.getImageData(0, 0, sw, sh).data, sw, sh)

  let threads: Thread[] = []
  let d = 1
  let ambientUntil = 0
  let lastDrift = 0
  let lastHand = 0
  let glow = 0

  // a lettering point (0–1, in the stage's quad, which is drawn at 95%) in silk-canvas pixels
  const toCanvas = (u: number, v: number): [number, number] => {
    const hr = hero.getBoundingClientRect()
    const sr = stage.getBoundingClientRect()
    return [(sr.left - hr.left + (0.025 + u * 0.95) * sr.width) * d, (sr.top - hr.top + (0.025 + v * 0.95) * sr.height) * d]
  }
  const spawn = (x: number, y: number, vx: number, vy: number, mirror: number) =>
    threads.push({ x, y, px: x, py: y, vx, vy, life: 0, max: 900 + Math.random() * 1400, colour: colours[(Math.random() * colours.length) | 0], mirror })

  const fx = {
    visible: false,
    active: () => fx.visible && (threads.length > 0 || lettering.writing || performance.now() < ambientUntil || glow > 0.01),
    step: (dt: number, now: number) => {
      const cap = silkCaps(loop.governor.level)
      if (lettering.writing) {
        for (let i = 0; i < (loop.governor.level >= 2 ? 3 : 1); i++) {
          const p = penPoint(buckets, lettering.progress, 4, Math.random)
          if (!p || threads.length >= cap.pen) continue
          const [x, y] = toCanvas(p[0], p[1])
          const a = Math.random() * Math.PI * 2
          spawn(x, y, Math.cos(a) * 0.6 * d, Math.sin(a) * 0.6 * d, 1)
        }
        ambientUntil = now + 5000
      } else if (now < ambientUntil && now - lastDrift > 90) {
        lastDrift = now
        const p = penPoint(buckets, Math.random(), 254, Math.random)
        if (p) {
          const [x, y] = toCanvas(p[0], p[1])
          spawn(x, y, 0, -0.3 * d, 1)
        }
      }
      // fade what is already drawn, then add light
      const w = canvas.width
      const h = canvas.height
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.globalCompositeOperation = 'destination-out'
      ctx.globalAlpha = 0.055
      ctx.fillRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'lighter'
      ctx.lineWidth = 1.3 * d
      ctx.lineCap = 'round'
      const t = now * 0.0003
      const cx = w / 2
      const cy = h * 0.45
      const keep: Thread[] = []
      for (const p of threads) {
        p.life += dt
        if (p.life > p.max) continue
        const ang = flowAngle(p.x, p.y, 0.0035 / d, t)
        p.vx = (p.vx + Math.cos(ang) * 0.05 * d) * 0.985
        p.vy = (p.vy + Math.sin(ang) * 0.05 * d) * 0.985
        p.px = p.x
        p.py = p.y
        p.x += p.vx * dt * 0.06
        p.y += p.vy * dt * 0.06
        ctx.strokeStyle = p.colour
        ctx.globalAlpha = 0.4 * (1 - p.life / p.max)
        for (let k = 0; k < p.mirror; k++) {
          const a = (k * Math.PI * 2) / p.mirror
          const ca = Math.cos(a)
          const sa = Math.sin(a)
          ctx.setTransform(ca, sa, -sa, ca, cx - ca * cx + sa * cy, cy - sa * cx - ca * cy)
          ctx.beginPath()
          ctx.moveTo(p.px, p.py)
          ctx.lineTo(p.x, p.y)
          ctx.stroke()
        }
        keep.push(p)
      }
      threads = keep
      glow = keep.length ? 1 : glow * 0.96 // let the last trails fade out before sleeping
    },
    setLevel: (level: Level) => {
      if (level > 0) fx.resize()
    },
    resize: () => {
      const r = hero.getBoundingClientRect()
      d = pixelRatio(loop.governor.level, devicePixelRatio)
      canvas.width = Math.round(r.width * d)
      canvas.height = Math.round(r.height * d)
      threads = []
    },
  }

  hero.addEventListener('pointermove', (e) => {
    if (loop.governor.level === 0) return
    const now = performance.now()
    if (now - lastHand < 16) return
    lastHand = now
    const cap = silkCaps(loop.governor.level)
    if (threads.filter((p) => p.mirror > 1).length >= cap.hand) return
    const r = hero.getBoundingClientRect()
    spawn((e.clientX - r.left) * d, (e.clientY - r.top) * d, (e.movementX || 0) * 0.05 * d, (e.movementY || 0) * 0.05 * d, cap.mirror)
    loop.wake()
  })

  fx.resize()
  loop.watch(hero, fx)
  return fx
}
