import { cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ClipsPlayer } from '@/components/home/clips-player'

// The writing clips (D-069): nothing loads in Lite mode, and one clip plays at a time.
let see: (seen: Record<string, boolean>) => void
const video = (n: string) => document.querySelector<HTMLVideoElement>(`[data-src="/${n}.mp4"]`)!
type State = { ended: boolean; paused: boolean }
const state: Record<string, State> = {}

beforeEach(() => {
  document.body.innerHTML = '<ul data-clips><video data-src="/a.mp4"></video><video data-src="/b.mp4"></video></ul>'
  for (const n of ['a', 'b']) {
    const s: State = (state[n] = { ended: false, paused: true })
    Object.defineProperties(video(n), { ended: { get: () => s.ended }, paused: { get: () => s.paused } })
    video(n).play = vi.fn(async () => void (s.paused = false))
    video(n).pause = vi.fn(() => void (s.paused = true))
  }
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: (e: unknown[]) => void) {
        see = (seen) => cb(Object.entries(seen).map(([n, isIntersecting]) => ({ target: video(n), isIntersecting })))
      }
      observe() {}
      disconnect() {}
    },
  )
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  delete document.documentElement.dataset.motion
})

describe('ClipsPlayer', () => {
  it('loads nothing in Lite mode', () => {
    document.documentElement.dataset.motion = 'lite'
    see = () => expect.unreachable()
    const before = see
    render(<ClipsPlayer />)
    expect(see).toBe(before) // no observer was made
    expect(video('a').src).toBe('')
  })

  it('plays one clip at a time, the next when it ends, and none twice', () => {
    document.documentElement.dataset.motion = 'full'
    render(<ClipsPlayer />)
    see({ a: true, b: true })
    expect(state.a.paused).toBe(false)
    expect(video('b').src).toBe('') // not fetched before its turn

    Object.assign(state.a, { ended: true, paused: true })
    video('a').dispatchEvent(new Event('ended'))
    expect(state.b.paused).toBe(false)

    Object.assign(state.b, { ended: true, paused: true })
    video('b').dispatchEvent(new Event('ended'))
    expect(video('a').play).toHaveBeenCalledTimes(1)
  })

  it('pauses off screen and carries on when seen again', () => {
    document.documentElement.dataset.motion = 'full'
    render(<ClipsPlayer />)
    see({ a: true })
    see({ a: false })
    expect(state.a.paused).toBe(true)
    see({ a: true })
    expect(state.a.paused).toBe(false)
  })
})
