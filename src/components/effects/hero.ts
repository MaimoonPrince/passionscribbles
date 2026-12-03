import { yieldToPage } from '@/components/effects/gl'
import { createLettering } from '@/components/effects/lettering'
import { createSilk } from '@/components/effects/silk'
import { createGovernor } from '@/lib/effects/governor'
import { createLoop } from '@/lib/effects/loop'

// Everything the hero animates, in one lazily loaded chunk (D-047). Started by hero-effects.tsx only
// with full motion (D-024), after the page is idle and the hero is near the screen.
export async function startHero(hero: HTMLElement, stage: HTMLElement) {
  const phone = matchMedia('(pointer: coarse)').matches || innerWidth < 700
  const loop = createLoop(createGovernor(phone))

  const stop = () => {
    loop.governor.level = 0
    delete stage.dataset.live // the still lettering shows again
    for (const c of hero.querySelectorAll('canvas')) c.remove() // the lettering's and the silk's
  }

  const lettering = await createLettering(stage, loop, phone, stop)
  if (!lettering) return // no WebGL: the still stays
  const level = lettering.setLevel
  lettering.setLevel = (l) => (l === 0 ? stop() : level(l))
  await yieldToPage() // the silk reads the image next; a separate task keeps start-up out of long tasks
  const silk = createSilk(hero, stage, lettering, loop)

  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect()
    lettering.setTarget((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)
  })
  hero.addEventListener('pointerleave', () => lettering.setTarget(0.5, 0.5))

  // Phones fire resize when the address bar hides; only a real width change re-sizes the canvas.
  let width = innerWidth
  let timer: ReturnType<typeof setTimeout> | undefined
  addEventListener('resize', () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      if (innerWidth === width || loop.governor.level === 0) return
      width = innerWidth
      lettering.resize()
      silk.resize()
    }, 200)
  })
}
