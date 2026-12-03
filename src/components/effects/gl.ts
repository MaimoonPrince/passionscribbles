// Small plain-WebGL helpers for the effects (no library, D-047).

export type Program = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }

function compile(gl: WebGLRenderingContext, type: number, src: string): WebGLShader {
  const s = gl.createShader(type)
  if (!s) throw new Error('shader')
  gl.shaderSource(s, src)
  gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader')
  return s
}

/** Links a program whose vertex shader reads `attribute vec2 aPos`, and finds all its uniforms. */
export function program(gl: WebGLRenderingContext, vs: string, fs: string): Program {
  const p = gl.createProgram()
  if (!p) throw new Error('program')
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs))
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs))
  gl.bindAttribLocation(p, 0, 'aPos')
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link')
  const u: Program['u'] = {}
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number
  for (let i = 0; i < n; i++) {
    const name = gl.getActiveUniform(p, i)?.name
    if (name) u[name] = gl.getUniformLocation(p, name)
  }
  return { p, u }
}

/** One full-screen quad, drawn with gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4). */
export function quad(gl: WebGLRenderingContext) {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
}

// Ends the current task so the browser can handle input and paint between slow set-up steps.
export const yieldToPage = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

/** Loads an image with the load event, not img.decode(): some browsers put decode() off for tabs they aren't showing. */
export const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`could not load ${src}`))
    img.src = src
  })
