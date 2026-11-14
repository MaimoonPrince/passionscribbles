// The two button shapes in the whole site (docs/05, section 2.2). 48px tall for one line; a label
// twice as long (Tamil, Hindi) wraps to a second line instead of being clipped. Hover styles in
// Tailwind 4 only apply on devices that can hover, so they don't stick on phones.
const base =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-pill px-[22px] py-2 text-center font-semibold leading-tight transition-[background-color,border-color,transform] duration-200 active:scale-[0.98]'

export const primaryButton = `${base} bg-slate text-paper hover:bg-storm`
export const quietButton = `${base} border border-mist bg-paper-2 text-ink hover:border-slate`
