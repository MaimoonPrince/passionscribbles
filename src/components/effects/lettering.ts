import { loadImage, program, quad, yieldToPage } from '@/components/effects/gl'
import { token } from '@/lib/effects/colour'
import { pixelRatio, type Level } from '@/lib/effects/governor'
import type { Effect, Loop } from '@/lib/effects/loop'

// The lettering writes itself in Maimoon's own stroke order (docs/08 section 7; D-049). lettering.webp
// holds R = ink coverage and G = reveal order (1–255); a pixel shows once the order is under `progress`,
// with a soft wet edge in sun. Light from the top left on the blurred ink gives it a slight 3D lift, a
// soft offset shadow sits under it, and the plane tilts a few degrees with the pointer.

const VS = `attribute vec2 aPos; uniform vec2 tilt; varying vec2 uv;
void main(){ uv = vec2(aPos.x*.5+.5, .5-aPos.y*.5);
  vec3 q = vec3(aPos*0.95, 0.);
  float cy=cos(tilt.y), sy=sin(tilt.y), cx=cos(tilt.x), sx=sin(tilt.x);
  q = vec3(q.x*cy, q.y, -q.x*sy);
  q = vec3(q.x, q.y*cx - q.z*sx, q.y*sx + q.z*cx);
  gl_Position = vec4(q.xy, 0., 1. + q.z*.35); }`
const FS = `precision mediump float; uniform sampler2D tex; uniform float prog; uniform vec2 px; uniform vec3 cream; uniform vec3 sun; varying vec2 uv;
float rev(vec2 u){ vec2 s = texture2D(tex, u).rg; return s.y <= 0.0 ? 0.0 : s.x * (1.0 - smoothstep(prog - 0.014, prog, s.y)); }
void main(){
  float a = rev(uv);
  float l = rev(uv - vec2(px.x*2.,0.)), r = rev(uv + vec2(px.x*2.,0.)), t = rev(uv - vec2(0.,px.y*2.)), b = rev(uv + vec2(0.,px.y*2.));
  vec3 n = normalize(vec3((l - r)*1.5, (b - t)*1.5, 1.0));
  float shade = 0.80 + 0.30*max(dot(n, normalize(vec3(-0.45, 0.55, 0.7))), 0.0);
  float sh = rev(uv - vec2(px.x*5., px.y*8.)) * 0.6;
  float o = texture2D(tex, uv).g;
  float wet = (1.0 - smoothstep(0.0, 0.03, prog - o)) * step(0.001, o);
  vec3 ink = cream * shade + sun * wet * 0.55;
  gl_FragColor = vec4(ink * a, a + sh * (1.0 - a)); }`

const SEEN = 'ps-lettering-written' // once per visit: later home views in the same tab start finished
const END = 1.02 // a little past 1, so the last strokes' wet edge dries

export type Lettering = Effect & {
  progress: number
  writing: boolean
  image: HTMLImageElement
  setTarget: (x: number, y: number) => void // pointer position in the hero, 0–1
  resize: () => void
}

export async function createLettering(stage: HTMLElement, loop: Loop, phone: boolean, onLost: () => void): Promise<Lettering | null> {
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.className = 'pointer-events-none absolute inset-0 size-full opacity-0 transition-opacity duration-500 group-data-[live]:opacity-100'
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true })
  if (!gl) return null
  const image = await loadImage('/lettering/lettering.webp')
  const prg = program(gl, VS, FS)
  await yieldToPage() // the shader compile and the texture upload are the heavy steps: one task each
  quad(gl)
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.useProgram(prg.p)
  gl.uniform1i(prg.u.tex, 0)
  gl.uniform2f(prg.u.px, 1 / image.naturalWidth, 1 / image.naturalHeight)
  gl.uniform3fv(prg.u.cream, token('cream'))
  gl.uniform3fv(prg.u.sun, token('sun'))
  canvas.addEventListener('webglcontextlost', onLost)

  const duration = phone ? 6000 : 7500
  const tilt = [0, 0]
  const target = [0, 0]
  let dirty = true
  const seen = sessionStorage.getItem(SEEN) === '1'

  const fx: Lettering = {
    visible: false,
    progress: seen ? END : 0,
    writing: !seen,
    image,
    active: () => fx.writing || dirty || Math.abs(tilt[0] - target[0]) + Math.abs(tilt[1] - target[1]) > 0.0005,
    step: (dt) => {
      if (fx.writing) {
        fx.progress = Math.min(END, fx.progress + (dt / duration) * END)
        if (fx.progress >= END) {
          fx.writing = false
          sessionStorage.setItem(SEEN, '1')
        }
      }
      tilt[0] += (target[0] - tilt[0]) * 0.08
      tilt[1] += (target[1] - tilt[1]) * 0.08
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform1f(prg.u.prog, fx.progress)
      gl.uniform2f(prg.u.tilt, tilt[0], tilt[1])
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      dirty = false
    },
    setLevel: (level: Level) => {
      if (level > 0) fx.resize()
    },
    setTarget: (x, y) => {
      // at most about ±3.5°: a gentle tilt, never a spin
      target[0] = (y - 0.5) * -0.1
      target[1] = (x - 0.5) * 0.12
      loop.wake()
    },
    resize: () => {
      const r = stage.getBoundingClientRect()
      const d = pixelRatio(loop.governor.level, devicePixelRatio)
      canvas.width = Math.max(1, Math.round(r.width * d))
      canvas.height = Math.max(1, Math.round(r.height * d))
      dirty = true
      loop.wake()
    },
  }
  stage.append(canvas)
  fx.resize()
  loop.watch(stage, fx)
  stage.dataset.live = ''
  return fx
}
