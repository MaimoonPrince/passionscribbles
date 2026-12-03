import { govern, type Governor, type Level } from '@/lib/effects/governor'

// One animation loop for every effect on the page (docs/08 section 10). It runs only while some visible
// effect has work to do, feeds the governor, and sleeps otherwise: nothing moves on a timer.
export type Effect = {
  visible: boolean
  active: () => boolean // has work this frame
  step: (dt: number, now: number) => void
  setLevel: (level: Level) => void // the governor stepped down (0 = stop and leave the still picture)
}

export function createLoop(governor: Governor) {
  const effects: Effect[] = []
  let running = false
  let last = 0

  const frame = (now: number) => {
    const dt = Math.min(50, now - last)
    last = now
    let busy = false
    for (const fx of effects) {
      if (!fx.visible || !fx.active()) continue
      fx.step(dt, now)
      busy = true
    }
    if (busy && govern(governor, dt, now)) for (const fx of effects) fx.setLevel(governor.level)
    if (busy && governor.level > 0) requestAnimationFrame(frame)
    else running = false
  }

  const wake = () => {
    if (running || governor.level === 0) return
    running = true
    last = performance.now()
    requestAnimationFrame(frame)
  }

  // An effect runs only while its element is on (or near) the screen.
  const watch = (el: Element, fx: Effect) => {
    effects.push(fx)
    new IntersectionObserver(
      ([e]) => {
        fx.visible = e.isIntersecting
        if (fx.visible) wake()
      },
      { rootMargin: '120px' },
    ).observe(el)
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) wake()
  })

  return { wake, watch, governor }
}

export type Loop = ReturnType<typeof createLoop>
