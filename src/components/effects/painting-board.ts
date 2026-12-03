import { loadImage } from '@/components/effects/gl'
import { createGovernor, type Level } from '@/lib/effects/governor'
import { createLoop, type Effect } from '@/lib/effects/loop'
import { brushDirections, needsRescale, newestWins, richer, SAMPLE_H, SAMPLE_W, strokeWidth, toHex } from '@/lib/effects/paint-math'

// The painting board in the Drawing band (D-050). Whatever the visitor draws becomes a painting: each touch
// scatters tapered brush strokes that follow a hidden painting's own brush directions, in its colours. A
// spot painted again gets finer strokes, so detail builds up the longer they draw. Canvas 2D; strokes grow
// over a few frames, or appear at once with Lite mode (D-024), like the before/after slider.

type Stroke = { pts: [number, number][]; width: number; colour: [number, number, number]; drawn: number; ridge: boolean }
type Words = { loading: string; ready: string }
export type BoardOptions = { paintings: { id: string; credit: string }[]; words: Words; instant: boolean }

const CELL = 22 // css px: the grid that counts how often a spot was painted
const STEPS = 8 // segments per stroke

export function startBoard(root: HTMLElement, { paintings, words, instant: lite }: BoardOptions) {
  const easel = root.querySelector<HTMLElement>('[data-easel]')!
  const hint = root.querySelector<HTMLElement>('[data-hint]')!
  const credit = root.querySelector<HTMLElement>('[data-credit]')!
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.className = 'absolute inset-0 size-full'
  easel.prepend(canvas)
  const ctx = canvas.getContext('2d', { alpha: false })!
  const css = getComputedStyle(document.documentElement)
  const primer = css.getPropertyValue('--color-cream').trim()
  const weave = css.getPropertyValue('--color-ink-2').trim()
  const phone = matchMedia('(pointer: coarse)').matches || innerWidth < 700
  const loop = createLoop(createGovernor(phone))
  const instant = () => lite || loop.governor.level === 0

  const cache = new Map<string, { colours: Uint8ClampedArray; angle: Float32Array }>()
  const requests = newestWins()
  let ix = 0
  let shownId = ''
  let ready = false
  let colours = new Uint8ClampedArray(0)
  let angle = new Float32Array(0)
  let coverage = new Uint16Array(0)
  let cols = 0
  let rows = 0
  let d = 1
  let queue: Stroke[] = []
  let demo: ((dt: number) => void) | null = null

  const say = (text: string) => {
    hint.textContent = text
    hint.hidden = false
  }

  async function loadPainting(i: number) {
    const p = paintings[i]
    if (ready && shownId === p.id) return // already on the board: keep the visitor's work
    const ticket = requests.next()
    ready = false
    say(words.loading)
    credit.textContent = p.credit
    let entry = cache.get(p.id)
    if (!entry) {
      const img = await loadImage(`/paintings/${p.id}.webp`)
      const c = document.createElement('canvas')
      c.width = SAMPLE_W
      c.height = SAMPLE_H
      const x = c.getContext('2d', { willReadFrequently: true })!
      x.drawImage(img, 0, 0, SAMPLE_W, SAMPLE_H)
      const data = x.getImageData(0, 0, SAMPLE_W, SAMPLE_H).data
      entry = { colours: data, angle: brushDirections(data) }
      cache.set(p.id, entry)
    }
    if (!requests.isNewest(ticket)) return // a newer request is on its way
    shownId = p.id
    colours = entry.colours
    angle = entry.angle
    clearBoard()
    ready = true
  }

  function clearBoard() {
    const r = easel.getBoundingClientRect()
    d = Math.min(devicePixelRatio || 1, phone ? 1.5 : 2)
    canvas.width = Math.max(2, Math.round(r.width * d))
    canvas.height = Math.max(2, Math.round(r.height * d))
    ctx.globalAlpha = 1
    ctx.fillStyle = primer
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    // a faint canvas weave
    ctx.globalAlpha = 0.05
    ctx.fillStyle = weave
    for (let y = 0; y < canvas.height; y += 3 * d) ctx.fillRect(0, y, canvas.width, d * 0.6)
    ctx.globalAlpha = 1
    cols = Math.ceil(r.width / CELL)
    rows = Math.ceil(r.height / CELL)
    coverage = new Uint16Array(cols * rows)
    queue = []
    say(words.ready)
  }

  // A resize keeps the painting: it is scaled to the new size only when the width really changed.
  function resizeBoard() {
    const r = easel.getBoundingClientRect()
    const w = Math.max(2, Math.round(r.width * d))
    const h = Math.max(2, Math.round(r.height * d))
    if (!needsRescale(canvas.width, w)) return
    const copy = document.createElement('canvas')
    copy.width = canvas.width
    copy.height = canvas.height
    copy.getContext('2d')!.drawImage(canvas, 0, 0)
    const sx = w / canvas.width
    const sy = h / canvas.height
    canvas.width = w
    canvas.height = h
    ctx.drawImage(copy, 0, 0, w, h)
    for (const s of queue) for (const p of s.pts) [p[0], p[1]] = [p[0] * sx, p[1] * sy]
    cols = Math.ceil(r.width / CELL)
    rows = Math.ceil(r.height / CELL)
    coverage = new Uint16Array(cols * rows) // fresh counts; the picture itself stays
  }

  const sample = (u: number, v: number) => {
    const x = Math.min(SAMPLE_W - 1, Math.max(0, (u * SAMPLE_W) | 0))
    const y = Math.min(SAMPLE_H - 1, Math.max(0, (v * SAMPLE_H) | 0))
    const i = (y * SAMPLE_W + x) * 4
    return { rgb: [colours[i], colours[i + 1], colours[i + 2]] as [number, number, number], a: angle[y * SAMPLE_W + x] }
  }

  // One stroke from board point (bx, by) in device px: its spine follows the painting's directions.
  function makeStroke(bx: number, by: number): Stroke {
    const cell = Math.min(rows - 1, (by / d / CELL) | 0) * cols + Math.min(cols - 1, (bx / d / CELL) | 0)
    const width = strokeWidth(coverage[cell]++, Math.random()) * d
    const len = width * (3 + Math.random() * 3.5)
    const start = sample(bx / canvas.width, by / canvas.height)
    const jit = () => (Math.random() - 0.5) * 12
    const pts: [number, number][] = [[bx, by]]
    let [px, py] = [bx, by]
    let dx = Math.cos(start.a)
    let dy = Math.sin(start.a)
    if (Math.random() < 0.5) [dx, dy] = [-dx, -dy]
    for (let s = 1; s <= STEPS; s++) {
      const a = sample(px / canvas.width, py / canvas.height).a
      let nx = Math.cos(a)
      let ny = Math.sin(a)
      if (nx * dx + ny * dy < 0) [nx, ny] = [-nx, -ny] // keep going the same way
      dx = dx * 0.5 + nx * 0.5
      dy = dy * 0.5 + ny * 0.5
      const m = Math.hypot(dx, dy) || 1
      dx /= m
      dy /= m
      px += (dx * len) / STEPS
      py += (dy * len) / STEPS
      pts.push([px, py])
    }
    return { pts, width, colour: richer(start.rgb, [jit(), jit(), jit()]), drawn: 0, ridge: false }
  }

  // Draws a stroke's segments up to `upto` as a tapered ribbon, then a thin highlight ridge at the end.
  function drawStroke(s: Stroke, upto: number) {
    const P = s.pts
    const last = P.length - 1
    const wAt = (i: number) => s.width * (0.35 + 0.65 * Math.sin((Math.PI * Math.min(i, last)) / last) ** 0.6)
    ctx.globalAlpha = 1
    ctx.fillStyle = toHex(s.colour)
    for (let i = s.drawn; i < Math.min(upto, last); i++) {
      const [x0, y0] = P[i]
      const [x1, y1] = P[i + 1]
      const m = Math.hypot(y1 - y0, x1 - x0) || 1
      const nx = -(y1 - y0) / m
      const ny = (x1 - x0) / m
      const w0 = wAt(i) / 2
      const w1 = wAt(i + 1) / 2
      ctx.beginPath()
      ctx.moveTo(x0 + nx * w0, y0 + ny * w0)
      ctx.lineTo(x1 + nx * w1, y1 + ny * w1)
      ctx.lineTo(x1 - nx * w1, y1 - ny * w1)
      ctx.lineTo(x0 - nx * w0, y0 - ny * w0)
      ctx.closePath()
      ctx.fill()
      ctx.beginPath()
      ctx.arc(x1, y1, w1, 0, Math.PI * 2)
      ctx.fill()
    }
    s.drawn = Math.min(upto, last)
    if (s.drawn >= last && !s.ridge) {
      s.ridge = true
      ctx.strokeStyle = toHex(s.colour.map((v) => Math.min(255, v + 70)))
      ctx.globalAlpha = 0.35
      ctx.lineWidth = Math.max(0.8, s.width * 0.18)
      ctx.lineCap = 'round'
      const off = s.width * 0.18
      ctx.beginPath()
      ctx.moveTo(P[1][0] - off, P[1][1] - off)
      for (let i = 2; i < last; i++) ctx.lineTo(P[i][0] - off, P[i][1] - off)
      ctx.stroke()
      ctx.globalAlpha = 1
    }
  }

  // A touch at board point (bx, by): strokes scattered around it.
  function brush(bx: number, by: number, count: number) {
    if (!ready) return
    const radius = 34 * d
    for (let k = 0; k < count; k++) {
      const a = Math.random() * Math.PI * 2
      const r = Math.sqrt(Math.random()) * radius
      const s = makeStroke(bx + Math.cos(a) * r, by + Math.sin(a) * r)
      if (instant()) drawStroke(s, s.pts.length)
      else queue.push(s)
    }
    hint.hidden = true
    loop.wake()
  }

  const board: Effect = {
    visible: false,
    active: () => queue.length > 0 || demo !== null,
    step: (dt) => {
      demo?.(dt)
      // each growing stroke advances two segments a frame; a budget keeps frames light
      const n = Math.min(queue.length, loop.governor.level >= 2 ? 220 : 90)
      for (let i = 0; i < n; i++) drawStroke(queue[i], queue[i].drawn + 2)
      queue = queue.filter((s) => s.drawn < s.pts.length - 1 || !s.ridge)
    },
    setLevel: (level: Level) => {
      if (level > 0) return
      for (const s of queue) drawStroke(s, s.pts.length) // finish what was growing, then paint at once
      queue = []
      demo = null
    },
  }

  // "Let it paint": an invisible brush sweeps the board in loose rows over about 9 s (at once in Lite).
  function autoPaint() {
    let t = 0
    const total = 9000
    const sweep = (dt: number) => {
      t += dt
      const k = Math.min(1, t / total)
      const lines = 7
      const row = Math.floor(k * lines * 2)
      const along = (k * lines * 2) % 1
      const x = (row % 2 ? 1 - along : along) * canvas.width
      const y = (((row % lines) + 0.5) / lines) * canvas.height + Math.sin(along * 9) * 20 * d
      for (let j = 0; j < 3; j++) brush(x + (Math.random() - 0.5) * 80 * d, y + (Math.random() - 0.5) * 60 * d, 4)
      if (t >= total) demo = null
    }
    if (instant()) {
      for (let i = 0; i < 180; i++) sweep(total / 180)
      return
    }
    demo = sweep
    loop.wake()
  }

  let down = false
  let lastPt: [number, number] | null = null
  const boardPoint = (e: PointerEvent): [number, number] => {
    const r = easel.getBoundingClientRect()
    return [(e.clientX - r.left) * d, (e.clientY - r.top) * d]
  }
  easel.addEventListener('pointerdown', (e) => {
    down = true
    demo = null
    lastPt = boardPoint(e)
    try {
      easel.setPointerCapture(e.pointerId) // keep the stroke going if the finger slides off the board
    } catch {
      // not a pointer the browser can capture; painting still works
    }
    brush(lastPt[0], lastPt[1], 6)
  })
  easel.addEventListener('pointermove', (e) => {
    if (!down || !lastPt) return
    const p = boardPoint(e)
    const dist = Math.hypot(p[0] - lastPt[0], p[1] - lastPt[1]) / d
    if (dist < 3) return
    // fill the gap between events so fast drags stay continuous
    const steps = Math.ceil(dist / 14)
    for (let i = 1; i <= steps; i++) brush(lastPt[0] + ((p[0] - lastPt[0]) * i) / steps, lastPt[1] + ((p[1] - lastPt[1]) * i) / steps, Math.min(8, 2 + Math.round(dist / steps / 4)))
    lastPt = p
  })
  const up = () => {
    down = false
    lastPt = null
  }
  easel.addEventListener('pointerup', up)
  easel.addEventListener('pointercancel', up)

  root.querySelector('[data-act=next]')?.addEventListener('click', () => {
    demo = null
    ix = (ix + 1) % paintings.length
    loadPainting(ix).catch(() => {})
  })
  root.querySelector('[data-act=auto]')?.addEventListener('click', () => {
    if (ready) autoPaint()
  })
  root.querySelector('[data-act=clear]')?.addEventListener('click', () => {
    demo = null
    if (ready) clearBoard()
  })

  let width = innerWidth
  let timer: ReturnType<typeof setTimeout> | undefined
  addEventListener('resize', () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      if (innerWidth === width || !ready) return
      width = innerWidth
      resizeBoard()
    }, 200)
  })

  loop.watch(easel, board)
  return loadPainting(ix)
}
