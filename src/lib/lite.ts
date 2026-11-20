// Lite mode (docs/05 section 4.5; D-024): no smoothing, no pinning, no scroll-linked motion; every
// section composed at its final state. With no JavaScript the page is Lite too, because motion is
// only switched on by <html data-motion="full">.

export type Signals = {
  override: string | null // ?lite=1 or ?lite=0
  reducedMotion: boolean
  saveData: boolean
  deviceMemory: number | null // GB; Safari and Firefox don't report it
  cores: number
  touch: boolean
}

export function shouldUseLite(s: Signals): boolean {
  if (s.override === '1') return true
  if (s.override === '0') return false
  return s.reducedMotion || s.saveData || (s.deviceMemory != null && s.deviceMemory <= 2) || (s.touch && s.cores <= 4)
}

// The same rule, as the tiny script that runs in <head> before first paint (kept in step with
// shouldUseLite by tests/unit/lib/lite.test.ts). It only sets an attribute; it reads nothing personal.
export const LITE_SCRIPT = `(function(){try{var q=/[?&]lite=([01])/.exec(window.location.search),o=q?q[1]:null,n=navigator,c=n.connection||{},m=n.deviceMemory,l=o==='1'?true:o==='0'?false:window.matchMedia('(prefers-reduced-motion: reduce)').matches||!!c.saveData||(m!=null&&m<=2)||(n.maxTouchPoints>0&&(n.hardwareConcurrency||8)<=4);document.documentElement.dataset.motion=l?'lite':'full'}catch(e){}})()`
