// Passion Scribbles redesign v2 prototype (docs/08). Plain WebGL and Canvas 2D, no libraries.
// Three effects share one animation loop and one quality governor:
//   1. the lettering writes itself in Maimoon's stroke order (lettering.webp: R = ink, G = order)
//   2. silk threads trail the pen and follow the pointer (Canvas 2D, additive)
//   3. a painting board in the Drawing band: what visitors draw becomes a master painting (Canvas 2D)
// Effects never run when reduced motion, Save-Data, a weak device or "Low power" is on; the finished
// lettering is then a still picture. Each effect stops when offscreen or idle.
{
  'use strict'
  const $ = (s) => document.querySelector(s)
  const PALETTE = [[255, 201, 40], [255, 90, 60], [47, 91, 255], [31, 199, 154], [185, 166, 255]]
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const saveData = Boolean(navigator.connection && navigator.connection.saveData)
  const phone = matchMedia('(pointer: coarse)').matches || innerWidth < 700
  const weak = (navigator.deviceMemory && navigator.deviceMemory <= 2) || (phone && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4)
  let lowPower = reduce || saveData || Boolean(weak)

  // ---------- sample content (prototype only) ----------
  const reelTiles = ['Before', 'After', 'Drawing', 'Calligraphy', 'Before', 'After', 'Drawing', 'Workbook page']
  const reelColours = ['#FFC928', '#1FC79A', '#B9A6FF', '#FFD3C9', '#2F5BFF', '#FF5A3C', '#FFE9B8', '#DCEBFF']
  const reelHtml = reelTiles.map((t, i) => `<div class="t" style="background:${reelColours[i % reelColours.length]}"><span>${t}</span></div>`).join('')
  $('#reel').innerHTML = reelHtml + reelHtml // twice, so the row never runs out
  // The reel moves with the page's scroll, never on a timer (docs/05 section 5), and not at all
  // for reduced motion.
  if (!reduce) {
    const reel = $('#reel')
    let queued = false
    addEventListener('scroll', () => {
      if (queued) return
      queued = true
      requestAnimationFrame(() => {
        reel.style.transform = `translateX(${-Math.min(scrollY, 2000) * 0.35}px)`
        queued = false
      })
    }, { passive: true })
  }
  const CARDS = {
    workbooks: [
      { t: 'English Handwriting Workbook', f: ['Ages 5–9', 'Slanting', 'Hard copy', 'PDF too'], p: '₹1,800', b: 'Best seller', c: '#FFE9B8' },
      { t: 'Tamil Handwriting Workbook', f: ['Ages 5–9', 'Print', 'Hard copy', 'PDF too'], p: '₹1,800', b: 'New', c: '#DFF7EE' },
      { t: 'Cursive Practice Workbook', f: ['Ages 7+', 'Cursive', 'Hard copy', 'PDF too'], p: '₹1,800', b: 'PDF', c: '#FFE3DC' },
    ],
    courses: [
      { t: 'Handwriting improvement course', f: ['Online', 'Small batch', '2 months', 'Workbook included'], p: 'Fee', b: 'Batches open', c: '#DCE4FF' },
      { t: 'Calligraphy for beginners', f: ['Online', 'Small batch', 'Weekends', 'Kit list'], p: 'Fee', b: 'New', c: '#FFE9B8' },
    ],
    drawing: [
      { t: 'Drawing for young artists', f: ['Ages 6–12', 'Online', 'Small batch', 'Weekly'], p: 'Fee', b: 'Drawing', c: '#ECE6FF' },
      { t: 'Colour and composition', f: ['Ages 10+', 'Online', 'Small batch', 'Weekly'], p: 'Fee', b: 'Drawing', c: '#FFF0C2' },
    ],
  }
  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch])
  const renderCards = (key) => {
    $('#cards').innerHTML = CARDS[key]
      .map(
        (c) => `<article class="card"><div class="cover" style="background:${c.c}">Cover · 4:3<span class="badge">${esc(c.b)}</span></div>
      <div class="cbody"><h3>${esc(c.t)}</h3><div class="facts">${c.f.map((x) => `<span>${esc(x)}</span>`).join('')}</div>
      <div class="price">${esc(c.p)} <small>to confirm</small></div></div></article>`,
      )
      .join('')
  }
  renderCards('workbooks')
  const tabs = [...document.querySelectorAll('.tab')]
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => {
      tabs.forEach((x) => x.setAttribute('aria-selected', String(x === tab)))
      renderCards(tab.dataset.tab)
    })
    tab.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
      const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]
      next.focus()
      next.click()
    })
  })

  const menuBtn = $('#menu')
  menuBtn.addEventListener('click', () => {
    const open = document.querySelector('header').classList.toggle('open')
    menuBtn.setAttribute('aria-expanded', String(open))
  })
  document.querySelectorAll('#mainnav a').forEach((a) => a.addEventListener('click', () => {
    document.querySelector('header').classList.remove('open')
    menuBtn.setAttribute('aria-expanded', 'false')
  }))

  // ---------- one loop, one governor ----------
  // level 2 = full, 1 = lighter (lower resolution, fewer threads), 0 = effects off (still lettering)
  const gov = { level: phone ? 1 : 2, ema: 16, slowSince: 0 }
  const GOV_OFF = new URLSearchParams(location.search).get('gov') === 'off' // prototype testing only
  const effects = []
  let running = false
  let last = 0
  let fpsFrames = 0
  let fpsSince = 0
  const fpsEl = $('#fps')
  const qEl = $('#q')
  const showLevel = () => (qEl.textContent = lowPower ? 'still (low power)' : ['still', 'light', 'high'][gov.level])
  const dpr = () => (gov.level >= 2 ? Math.min(devicePixelRatio || 1, 1.5) : 1)
  const wake = () => {
    if (running || lowPower || gov.level === 0) return
    running = true
    last = performance.now()
    requestAnimationFrame(loop)
  }
  function loop(now) {
    const dt = Math.min(50, now - last)
    last = now
    let busy = false
    for (const fx of effects) if (fx.active()) busy = fx.step(dt, now) || busy
    // governor: if frames average over 24 ms for 2 s, step down a level
    gov.ema = gov.ema * 0.9 + dt * 0.1
    if (gov.ema > 24 && !GOV_OFF) {
      if (!gov.slowSince) gov.slowSince = now
      else if (now - gov.slowSince > 2000) {
        gov.level = Math.max(0, gov.level - 1)
        gov.slowSince = 0
        gov.ema = 16
        effects.forEach((fx) => fx.setLevel(gov.level))
        showLevel()
      }
    } else gov.slowSince = 0
    fpsFrames++
    if (now - fpsSince > 500) {
      fpsEl.textContent = String(Math.round((fpsFrames * 1000) / (now - fpsSince)))
      fpsFrames = 0
      fpsSince = now
    }
    if (busy && !lowPower && gov.level > 0) requestAnimationFrame(loop)
    else {
      running = false
      fpsEl.textContent = 'idle'
    }
  }
  const watch = (el, fx) => new IntersectionObserver(([e]) => { fx.visible = e.isIntersecting; if (e.isIntersecting) wake() }, { rootMargin: '120px' }).observe(el)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake() })

  // The load event, not img.decode(): some browsers put decode() off for tabs they aren't showing.
  const loadImage = (src) =>
    new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error(`could not load ${src}`))
      img.src = src
    })

  // ---------- GL helpers ----------
  function compile(gl, type, src) {
    const s = gl.createShader(type)
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader')
    return s
  }
  function program(gl, vs, fs) {
    const p = gl.createProgram()
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs))
    gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs))
    gl.bindAttribLocation(p, 0, 'aPos')
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link')
    const u = {}
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS)
    for (let i = 0; i < n; i++) {
      const name = gl.getActiveUniform(p, i).name
      u[name] = gl.getUniformLocation(p, name)
    }
    return { p, u }
  }
  function quad(gl) {
    const b = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, b)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  }

  // ---------- 1. lettering ----------
  const stage = $('#stage')
  const inkCanvas = $('#ink')
  const lettering = { visible: false, prog: 1.02, writing: false, gl: null, tex: null, prg: null, w: 0, h: 0, tilt: [0, 0], target: [0, 0], buckets: null, dirty: true }
  const DURATION = phone ? 6000 : 7500
  lettering.active = () => lettering.visible && lettering.gl && (lettering.writing || lettering.dirty || Math.abs(lettering.tilt[0] - lettering.target[0]) + Math.abs(lettering.tilt[1] - lettering.target[1]) > 0.0005)
  lettering.setLevel = (level) => { if (level === 0) stopEffects(); else lettering.resize() }
  lettering.resize = () => {
    const r = stage.getBoundingClientRect()
    const d = dpr()
    inkCanvas.width = Math.max(1, Math.round(r.width * d))
    inkCanvas.height = Math.max(1, Math.round(r.height * d))
    lettering.dirty = true
  }
  lettering.step = (dt) => {
    const L = lettering
    const gl = L.gl
    if (L.writing) {
      L.prog = Math.min(1.02, L.prog + (dt / DURATION) * 1.02)
      if (L.prog >= 1.02) L.writing = false
    }
    L.tilt[0] += (L.target[0] - L.tilt[0]) * 0.08
    L.tilt[1] += (L.target[1] - L.tilt[1]) * 0.08
    gl.viewport(0, 0, inkCanvas.width, inkCanvas.height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.useProgram(L.prg.p)
    gl.uniform1f(L.prg.u.prog, L.prog)
    gl.uniform2f(L.prg.u.tilt, L.tilt[0], L.tilt[1])
    gl.uniform2f(L.prg.u.px, 1 / L.w, 1 / L.h)
    gl.uniform1i(L.prg.u.tex, 0)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    L.dirty = false
    return true
  }
  const LET_VS = `attribute vec2 aPos; uniform vec2 tilt; varying vec2 uv;
    void main(){ uv = vec2(aPos.x*.5+.5, .5-aPos.y*.5);
      vec3 q = vec3(aPos*0.95, 0.);
      float cy=cos(tilt.y), sy=sin(tilt.y), cx=cos(tilt.x), sx=sin(tilt.x);
      q = vec3(q.x*cy, q.y, -q.x*sy);
      q = vec3(q.x, q.y*cx - q.z*sx, q.y*sx + q.z*cx);
      gl_Position = vec4(q.xy, 0., 1. + q.z*.35); }`
  const LET_FS = `precision mediump float; uniform sampler2D tex; uniform float prog; uniform vec2 px; varying vec2 uv;
    float rev(vec2 u){ vec2 s = texture2D(tex, u).rg; return s.y <= 0.0 ? 0.0 : s.x * (1.0 - smoothstep(prog - 0.014, prog, s.y)); }
    void main(){
      float a = rev(uv);
      float l = rev(uv - vec2(px.x*2.,0.)), r = rev(uv + vec2(px.x*2.,0.)), t = rev(uv - vec2(0.,px.y*2.)), b = rev(uv + vec2(0.,px.y*2.));
      vec3 n = normalize(vec3((l - r)*1.5, (b - t)*1.5, 1.0));
      float shade = 0.80 + 0.30*max(dot(n, normalize(vec3(-0.45, 0.55, 0.7))), 0.0);
      float sh = rev(uv - vec2(px.x*5., px.y*8.)) * 0.6;
      float o = texture2D(tex, uv).g;
      float wet = (1.0 - smoothstep(0.0, 0.03, prog - o)) * step(0.001, o);
      vec3 ink = vec3(1.0, 0.968, 0.925) * shade + vec3(1.0, 0.79, 0.16) * wet * 0.55;
      float alpha = a + sh * (1.0 - a);
      gl_FragColor = vec4(ink * a, alpha); }`
  async function initLettering() {
    const gl = inkCanvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true })
    if (!gl) return
    const img = await loadImage('lettering.webp')
    lettering.w = img.naturalWidth
    lettering.h = img.naturalHeight
    lettering.prg = program(gl, LET_VS, LET_FS)
    quad(gl)
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    lettering.tex = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, lettering.tex)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    // pen-tip points for the silk: ink pixels grouped by reveal order, from a quarter-size copy
    const sw = Math.round(img.naturalWidth / 4)
    const shh = Math.round(img.naturalHeight / 4)
    const c2 = document.createElement('canvas')
    c2.width = sw
    c2.height = shh
    const x2 = c2.getContext('2d', { willReadFrequently: true })
    x2.drawImage(img, 0, 0, sw, shh)
    const data = x2.getImageData(0, 0, sw, shh).data
    const buckets = Array.from({ length: 256 }, () => [])
    for (let y = 0; y < shh; y++)
      for (let x = 0; x < sw; x++) {
        const i = (y * sw + x) * 4
        if (data[i] > 140 && data[i + 1] > 0) buckets[data[i + 1]].push((x + 0.5) / sw, (y + 0.5) / shh)
      }
    lettering.buckets = buckets
    lettering.gl = gl
    lettering.resize()
    stage.classList.add('live')
    effects.push(lettering)
    watch(stage, lettering)
    startWriting()
  }
  function startWriting() {
    lettering.prog = 0
    lettering.writing = true
    silk.penUntil = performance.now() + DURATION + 300
    wake()
  }
  // a pen-tip point near the current reveal, in hero-canvas pixels
  function penPoint(spread) {
    const B = lettering.buckets
    if (!B) return null
    const k = Math.round(Math.min(1, lettering.prog) * 254) + 1
    for (let tries = 0; tries < 6; tries++) {
      const b = B[Math.max(1, Math.min(255, k - Math.floor(Math.random() * spread)))]
      if (b && b.length) {
        const j = (Math.random() * (b.length / 2)) | 0
        return uvToSilk(b[j * 2], b[j * 2 + 1])
      }
    }
    return null
  }
  function uvToSilk(u, v) {
    const hr = hero.getBoundingClientRect()
    const sr = stage.getBoundingClientRect()
    const d = silk.d
    return [(sr.left - hr.left + (0.025 + u * 0.95) * sr.width) * d, (sr.top - hr.top + (0.025 + v * 0.95) * sr.height) * d]
  }

  // ---------- 2. silk ----------
  const hero = $('.hero')
  const silkCanvas = $('#silk')
  const silk = { visible: false, ctx: silkCanvas.getContext('2d'), parts: [], d: 1, penUntil: 0, ambientUntil: 0, lastSpawn: 0, w: 0, h: 0, glow: 0 }
  const caps = () => (gov.level >= 2 ? { pen: 320, hand: 140, sym: 6 } : { pen: 140, hand: 60, sym: 4 })
  silk.resize = () => {
    const r = hero.getBoundingClientRect()
    silk.d = dpr()
    silkCanvas.width = Math.round(r.width * silk.d)
    silkCanvas.height = Math.round(r.height * silk.d)
    silk.w = silkCanvas.width
    silk.h = silkCanvas.height
  }
  silk.setLevel = (level) => { if (level === 0) stopEffects(); else silk.resize() }
  silk.active = () => silk.visible && (silk.parts.length > 0 || performance.now() < silk.penUntil || performance.now() < silk.ambientUntil || silk.glow > 0.01)
  function spawn(x, y, vx, vy, sym) {
    const c = PALETTE[(Math.random() * PALETTE.length) | 0]
    silk.parts.push({ x, y, px: x, py: y, vx, vy, life: 0, max: 900 + Math.random() * 1400, c, sym })
  }
  silk.step = (dt, now) => {
    const ctx = silk.ctx
    const cap = caps()
    // pen trails while writing, a gentle drift for a few seconds after
    if (now < silk.penUntil && lettering.writing) {
      for (let i = 0; i < (gov.level >= 2 ? 3 : 1); i++) {
        const p = penPoint(4)
        if (p && silk.parts.length < cap.pen) {
          const a = Math.random() * Math.PI * 2
          spawn(p[0], p[1], Math.cos(a) * 0.6 * silk.d, Math.sin(a) * 0.6 * silk.d, 1)
        }
      }
      silk.ambientUntil = now + 5000
    } else if (now < silk.ambientUntil && now - silk.lastSpawn > 90 && lettering.buckets) {
      silk.lastSpawn = now
      const B = lettering.buckets[1 + ((Math.random() * 254) | 0)]
      if (B && B.length) {
        const j = (Math.random() * (B.length / 2)) | 0
        const p = uvToSilk(B[j * 2], B[j * 2 + 1])
        spawn(p[0], p[1], 0, -0.3 * silk.d, 1)
      }
    }
    // fade what is already drawn, then add light
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fillStyle = 'rgba(0,0,0,0.055)'
    ctx.fillRect(0, 0, silk.w, silk.h)
    ctx.globalCompositeOperation = 'lighter'
    ctx.lineWidth = 1.3 * silk.d
    ctx.lineCap = 'round'
    const t = now * 0.0003
    const cx = silk.w / 2
    const cy = silk.h * 0.45
    const keep = []
    for (const p of silk.parts) {
      p.life += dt
      if (p.life > p.max) continue
      const s = 0.0035 / silk.d
      const ang = (Math.sin(p.x * s * 1.7 + t) + Math.sin(p.y * s * 1.3 - t * 0.8) + Math.sin((p.x + p.y) * s * 0.9 + t * 1.6)) * 1.3
      p.vx = (p.vx + Math.cos(ang) * 0.05 * silk.d) * 0.985
      p.vy = (p.vy + Math.sin(ang) * 0.05 * silk.d) * 0.985
      p.px = p.x
      p.py = p.y
      p.x += p.vx * dt * 0.06
      p.y += p.vy * dt * 0.06
      const fade = 1 - p.life / p.max
      ctx.strokeStyle = `rgba(${p.c[0]},${p.c[1]},${p.c[2]},${(0.4 * fade).toFixed(3)})`
      for (let k = 0; k < p.sym; k++) {
        const a = (k * Math.PI * 2) / p.sym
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
    silk.parts = keep
    silk.glow = keep.length ? 1 : silk.glow * 0.96 // let the last trails fade out before sleeping
    return true
  }
  let lastHand = 0
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    lettering.target = [(y - 0.5) * -0.1, (x - 0.5) * 0.12]
    if (lowPower || gov.level === 0) return
    const now = performance.now()
    if (now - lastHand > 16) {
      lastHand = now
      const cap = caps()
      const hand = silk.parts.filter((p) => p.sym > 1).length
      if (hand < cap.hand) {
        const d = silk.d
        spawn(x * silk.w, y * silk.h, (e.movementX || 0) * 0.05 * d, (e.movementY || 0) * 0.05 * d, cap.sym)
      }
    }
    wake()
  })
  hero.addEventListener('pointerleave', () => { lettering.target = [0, 0]; wake() })

  // ---------- 3. the painting board ----------
  // Whatever the visitor draws becomes a painting: each touch spawns tapered brush strokes that follow
  // the hidden painting's own brush directions, in its own colours. A cell painted again gets finer
  // strokes, so detail builds up the longer they draw. Canvas 2D; strokes grow over a few frames.
  const easel = $('#easel')
  const paintCanvas = $('#paint')
  const pctx = paintCanvas.getContext('2d', { alpha: false })
  const PAINTINGS = [
    { id: 'wheat-field', credit: 'Wheat Field with Cypresses · Vincent van Gogh, 1889 · The Met, public domain' },
    { id: 'self-portrait', credit: 'Self-Portrait with a Straw Hat · Vincent van Gogh, 1887 · The Met, public domain' },
    { id: 'milkmaid', credit: 'The Milkmaid · Johannes Vermeer, about 1660 · Rijksmuseum, public domain' },
    { id: 'great-wave', credit: 'The Great Wave off Kanagawa · Katsushika Hokusai, about 1830–32 · The Met, public domain' },
  ]
  const PRIMER = '#F3EBDD' // a primed canvas, before any paint
  const SW = 320 // the size the painting is analysed at
  const SH = 240
  const paint = {
    visible: false,
    ix: 0,
    ready: false,
    colours: null, // Uint8ClampedArray, SW × SH × 4
    angle: null, // Float32Array, SW × SH: brush direction (radians)
    coverage: null, // Uint16Array of cells: how often each cell was painted
    queue: [], // strokes still growing
    w: 0,
    h: 0,
    d: 1,
    demo: null,
    lastInput: 0,
    cache: new Map(),
  }
  const CELL = 22 // css px
  const instant = () => reduce || lowPower || gov.level === 0

  let loadSeq = 0
  async function loadPainting(ix) {
    if (paint.ready && paint.loadedId === PAINTINGS[ix].id) return // already on the board: keep the visitor's work
    const seq = ++loadSeq // only the newest request may change the board
    paint.ready = false
    $('#hint').textContent = 'Getting the paints ready…'
    $('#hint').hidden = false
    const p = PAINTINGS[ix]
    $('#credit').textContent = `Painting: ${p.credit}`
    let entry = paint.cache.get(p.id)
    if (!entry) {
      const img = await loadImage(`paintings/${p.id}.webp`)
      const c = document.createElement('canvas')
      c.width = SW
      c.height = SH
      const x = c.getContext('2d', { willReadFrequently: true })
      x.drawImage(img, 0, 0, SW, SH)
      const colours = x.getImageData(0, 0, SW, SH).data
      entry = { colours, angle: brushDirections(colours) }
      paint.cache.set(p.id, entry)
    }
    if (seq !== loadSeq) return
    paint.loadedId = p.id
    paint.colours = entry.colours
    paint.angle = entry.angle
    clearBoard()
    paint.ready = true
  }

  // Brush direction at each pixel: along the edges (perpendicular to the brightness gradient), from a
  // smoothed structure tensor, so strokes follow wheat, swirls, cheeks and the curl of a wave.
  function brushDirections(c) {
    const N = SW * SH
    const L = new Float32Array(N)
    for (let i = 0; i < N; i++) L[i] = 0.299 * c[i * 4] + 0.587 * c[i * 4 + 1] + 0.114 * c[i * 4 + 2]
    const xx = new Float32Array(N)
    const yy = new Float32Array(N)
    const xy = new Float32Array(N)
    for (let y = 1; y < SH - 1; y++)
      for (let x = 1; x < SW - 1; x++) {
        const i = y * SW + x
        const gx = L[i - SW + 1] + 2 * L[i + 1] + L[i + SW + 1] - L[i - SW - 1] - 2 * L[i - 1] - L[i + SW - 1]
        const gy = L[i + SW - 1] + 2 * L[i + SW] + L[i + SW + 1] - L[i - SW - 1] - 2 * L[i - SW] - L[i - SW + 1]
        xx[i] = gx * gx
        yy[i] = gy * gy
        xy[i] = gx * gy
      }
    const blur = (a, r) => {
      const t = new Float32Array(N)
      for (let y = 0; y < SH; y++) {
        let s = 0
        for (let x = -r; x <= r; x++) s += a[y * SW + Math.min(SW - 1, Math.max(0, x))]
        for (let x = 0; x < SW; x++) {
          t[y * SW + x] = s / (2 * r + 1)
          s += a[y * SW + Math.min(SW - 1, x + r + 1)] - a[y * SW + Math.max(0, x - r)]
        }
      }
      for (let x = 0; x < SW; x++) {
        let s = 0
        for (let y = -r; y <= r; y++) s += t[Math.min(SH - 1, Math.max(0, y)) * SW + x]
        for (let y = 0; y < SH; y++) {
          a[y * SW + x] = s / (2 * r + 1)
          s += t[Math.min(SH - 1, y + r + 1) * SW + x] - t[Math.max(0, y - r) * SW + x]
        }
      }
    }
    blur(xx, 4)
    blur(yy, 4)
    blur(xy, 4)
    const angle = new Float32Array(N)
    for (let i = 0; i < N; i++) angle[i] = 0.5 * Math.atan2(2 * xy[i], xx[i] - yy[i]) + Math.PI / 2
    return angle
  }

  function clearBoard() {
    const r = easel.getBoundingClientRect()
    paint.d = Math.min(devicePixelRatio || 1, phone ? 1.5 : 2)
    paintCanvas.width = Math.max(2, Math.round(r.width * paint.d))
    paintCanvas.height = Math.max(2, Math.round(r.height * paint.d))
    paint.w = paintCanvas.width
    paint.h = paintCanvas.height
    pctx.fillStyle = PRIMER
    pctx.fillRect(0, 0, paint.w, paint.h)
    // faint canvas weave
    pctx.globalAlpha = 0.05
    pctx.fillStyle = '#7a6a50'
    for (let y = 0; y < paint.h; y += 3 * paint.d) pctx.fillRect(0, y, paint.w, paint.d * 0.6)
    pctx.globalAlpha = 1
    paint.cols = Math.ceil(r.width / CELL)
    paint.rows = Math.ceil(r.height / CELL)
    paint.coverage = new Uint16Array(paint.cols * paint.rows)
    paint.queue = []
    $('#hint').textContent = 'Draw anything. It becomes a painting.'
    $('#hint').hidden = false
  }

  // A resize keeps the painting. Phones fire resize when the address bar hides on scroll; the board's
  // size follows its width, so usually nothing changes. If it does, the picture is scaled to fit.
  function resizeBoard() {
    const r = easel.getBoundingClientRect()
    const w = Math.max(2, Math.round(r.width * paint.d))
    const h = Math.max(2, Math.round(r.height * paint.d))
    if (Math.abs(w - paint.w) < 2 && Math.abs(h - paint.h) < 2) return
    const copy = document.createElement('canvas')
    copy.width = paint.w
    copy.height = paint.h
    copy.getContext('2d').drawImage(paintCanvas, 0, 0)
    paintCanvas.width = w
    paintCanvas.height = h
    pctx.drawImage(copy, 0, 0, w, h)
    const sx = w / paint.w
    const sy = h / paint.h
    for (const s of paint.queue) for (const p of s.pts) { p[0] *= sx; p[1] *= sy }
    paint.w = w
    paint.h = h
  }

  const sample = (u, v) => {
    const x = Math.min(SW - 1, Math.max(0, (u * SW) | 0))
    const y = Math.min(SH - 1, Math.max(0, (v * SH) | 0))
    const i = (y * SW + x) * 4
    return [paint.colours[i], paint.colours[i + 1], paint.colours[i + 2], paint.angle[y * SW + x]]
  }

  // One brush stroke starting at board point (bx, by) in device px: its spine follows the painting's
  // directions; its width depends on how often that spot has been painted.
  function makeStroke(bx, by) {
    const cssX = bx / paint.d
    const cssY = by / paint.d
    const cell = Math.min(paint.rows - 1, (cssY / CELL) | 0) * paint.cols + Math.min(paint.cols - 1, (cssX / CELL) | 0)
    const n = paint.coverage[cell]++
    const width = Math.max(2, 13 * Math.pow(0.78, n)) * (0.75 + Math.random() * 0.5) * paint.d
    const len = width * (3 + Math.random() * 3.5)
    const steps = 8
    const [r, g, b, a0] = sample(bx / paint.w, by / paint.h)
    // a touch richer than the photo of the canvas, with a little variation between strokes
    const grey = 0.3 * r + 0.59 * g + 0.11 * b
    const sat = 1.28
    const jit = () => (Math.random() - 0.5) * 12
    const colour = [r, g, b].map((v) => Math.max(0, Math.min(255, (grey + (v - grey) * sat + jit()) | 0)))
    const pts = [[bx, by]]
    let px = bx
    let py = by
    let dx = Math.cos(a0)
    let dy = Math.sin(a0)
    if (Math.random() < 0.5) { dx = -dx; dy = -dy }
    for (let s = 1; s <= steps; s++) {
      const a = sample(px / paint.w, py / paint.h)[3]
      let nx = Math.cos(a)
      let ny = Math.sin(a)
      if (nx * dx + ny * dy < 0) { nx = -nx; ny = -ny } // keep going the same way
      dx = dx * 0.5 + nx * 0.5
      dy = dy * 0.5 + ny * 0.5
      const m = Math.hypot(dx, dy) || 1
      dx /= m
      dy /= m
      px += (dx * len) / steps
      py += (dy * len) / steps
      pts.push([px, py])
    }
    return { pts, width, colour, drawn: 0 }
  }

  // Draws segments [from, to) of a stroke as a tapered ribbon, then a thin highlight ridge at the end.
  function drawStroke(s, upto) {
    const P = s.pts
    const last = P.length - 1
    const wAt = (i) => s.width * (0.35 + 0.65 * Math.sin((Math.PI * Math.min(i, last)) / last) ** 0.6)
    pctx.fillStyle = `rgb(${s.colour[0]},${s.colour[1]},${s.colour[2]})`
    for (let i = s.drawn; i < Math.min(upto, last); i++) {
      const [x0, y0] = P[i]
      const [x1, y1] = P[i + 1]
      const nx = -(y1 - y0)
      const ny = x1 - x0
      const m = Math.hypot(nx, ny) || 1
      const w0 = wAt(i) / 2
      const w1 = wAt(i + 1) / 2
      pctx.beginPath()
      pctx.moveTo(x0 + (nx / m) * w0, y0 + (ny / m) * w0)
      pctx.lineTo(x1 + (nx / m) * w1, y1 + (ny / m) * w1)
      pctx.lineTo(x1 - (nx / m) * w1, y1 - (ny / m) * w1)
      pctx.lineTo(x0 - (nx / m) * w0, y0 - (ny / m) * w0)
      pctx.closePath()
      pctx.fill()
      pctx.beginPath()
      pctx.arc(x1, y1, w1, 0, Math.PI * 2)
      pctx.fill()
    }
    s.drawn = Math.min(upto, last)
    if (s.drawn >= last && !s.ridge) {
      s.ridge = true
      const [r, g, b] = s.colour
      pctx.strokeStyle = `rgba(${Math.min(255, r + 70)},${Math.min(255, g + 70)},${Math.min(255, b + 70)},0.35)`
      pctx.lineWidth = Math.max(0.8, s.width * 0.18)
      pctx.lineCap = 'round'
      pctx.beginPath()
      const off = s.width * 0.18
      pctx.moveTo(P[1][0] - off, P[1][1] - off)
      for (let i = 2; i < last; i++) pctx.lineTo(P[i][0] - off, P[i][1] - off)
      pctx.stroke()
    }
  }

  // A touch at board point (bx, by): strokes scattered around it, more for a longer move.
  function brush(bx, by, count) {
    if (!paint.ready) return
    const radius = 34 * paint.d
    for (let k = 0; k < count; k++) {
      const a = Math.random() * Math.PI * 2
      const r = Math.sqrt(Math.random()) * radius
      const s = makeStroke(bx + Math.cos(a) * r, by + Math.sin(a) * r)
      if (instant()) drawStroke(s, s.pts.length)
      else paint.queue.push(s)
    }
    paint.lastInput = performance.now()
    $('#hint').hidden = true
    wake()
  }

  paint.active = () => paint.visible && (paint.queue.length > 0 || Boolean(paint.demo))
  paint.setLevel = (level) => { if (level === 0) stopEffects() }
  paint.step = (dt) => {
    if (paint.demo) paint.demo(dt)
    // each growing stroke advances a couple of segments a frame; a budget keeps frames light
    const budget = gov.level >= 2 ? 220 : 90
    const q = paint.queue
    const n = Math.min(q.length, budget)
    for (let i = 0; i < n; i++) drawStroke(q[i], q[i].drawn + 2)
    paint.queue = q.filter((s) => s.drawn < s.pts.length - 1 || !s.ridge)
    return true
  }

  // "Let it paint": an invisible brush sweeps the board in loose rows, coarse then fine.
  function autoPaint() {
    let t = 0
    const total = 9000
    paint.demo = (dt) => {
      t += dt
      const k = t / total
      const rows = 7
      const row = Math.floor(k * rows * 2)
      const along = (k * rows * 2) % 1
      const x = (row % 2 ? 1 - along : along) * paint.w
      const y = ((row % rows) + 0.5) / rows * paint.h + Math.sin(along * 9) * 20 * paint.d
      for (let j = 0; j < 3; j++) brush(x + (Math.random() - 0.5) * 80 * paint.d, y + (Math.random() - 0.5) * 60 * paint.d, 4)
      if (t >= total) paint.demo = null
    }
    wake()
  }

  let down = false
  let lastPt = null
  const boardPoint = (e) => {
    const r = easel.getBoundingClientRect()
    return [(e.clientX - r.left) * paint.d, (e.clientY - r.top) * paint.d]
  }
  easel.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return
    down = true
    paint.demo = null
    lastPt = boardPoint(e)
    try {
      easel.setPointerCapture(e.pointerId) // keep the stroke going if the finger slides off the board
    } catch {
      // not a pointer the browser can capture; painting still works
    }
    brush(lastPt[0], lastPt[1], 6)
  })
  easel.addEventListener('pointermove', (e) => {
    if (!down) return
    const p = boardPoint(e)
    const dist = Math.hypot(p[0] - lastPt[0], p[1] - lastPt[1]) / paint.d
    if (dist < 3) return
    // fill the gap between events so fast drags stay continuous
    const steps = Math.ceil(dist / 14)
    for (let i = 1; i <= steps; i++) {
      const x = lastPt[0] + ((p[0] - lastPt[0]) * i) / steps
      const y = lastPt[1] + ((p[1] - lastPt[1]) * i) / steps
      brush(x, y, Math.min(8, 2 + Math.round(dist / steps / 4)))
    }
    lastPt = p
  })
  const up = () => { down = false; lastPt = null }
  easel.addEventListener('pointerup', up)
  easel.addEventListener('pointercancel', up)
  $('#nextPainting').addEventListener('click', () => {
    paint.demo = null
    paint.ix = (paint.ix + 1) % PAINTINGS.length
    loadPainting(paint.ix).catch(() => {})
  })
  $('#autoPaint').addEventListener('click', () => { if (paint.ready) autoPaint() })
  $('#clearBoard').addEventListener('click', () => { paint.demo = null; if (paint.ready) clearBoard() })
  // The board needs its painting only when the visitor gets near it.
  new IntersectionObserver(([e], obs) => {
    if (!e.isIntersecting) return
    obs.disconnect()
    loadPainting(paint.ix).then(() => {
      effects.push(paint)
      watch(easel, paint)
      paint.visible = true
    }).catch(() => {})
  }, { rootMargin: '300px' }).observe(easel)

  // ---------- start, stop, controls ----------
  function stopEffects() {
    stage.classList.remove('live')
    silk.ctx.clearRect(0, 0, silk.w, silk.h)
    silk.parts = []
    showLevel()
  }
  function startEffects() {
    if (lowPower || gov.level === 0) { showLevel(); return }
    silk.resize()
    if (!effects.includes(silk)) { effects.push(silk); watch(hero, silk) }
    if (!lettering.gl) initLettering().catch(() => {})
    else { stage.classList.add('live'); lettering.resize(); startWriting() }
    showLevel()
  }
  $('#replay').addEventListener('click', () => {
    if (lowPower || gov.level === 0 || !lettering.gl) return
    stage.classList.add('live')
    startWriting()
  })
  const lowBtn = $('#low')
  lowBtn.setAttribute('aria-pressed', String(lowPower))
  lowBtn.addEventListener('click', () => {
    lowPower = !lowPower
    lowBtn.setAttribute('aria-pressed', String(lowPower))
    if (lowPower) stopEffects()
    else { gov.level = phone ? 1 : 2; effects.forEach((fx) => fx.setLevel && fx.setLevel(gov.level)); startEffects() }
  })
  let resizeTimer
  addEventListener('resize', () => {
    clearTimeout(resizeTimer)
    resizeTimer = setTimeout(() => {
      if (lowPower || gov.level === 0) return
      silk.resize()
      if (lettering.gl) lettering.resize()
      if (paint.ready) resizeBoard()
      wake()
    }, 200)
  })

  // Effects start only after the page has loaded and the browser is idle: the still lettering and
  // the page itself come first.
  const go = () => (window.requestIdleCallback ? requestIdleCallback(startEffects, { timeout: 1500 }) : setTimeout(startEffects, 300))
  if (document.readyState === 'complete') go()
  else addEventListener('load', go)
}
