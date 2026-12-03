// The two button shapes in the whole site (docs/05 section 2.2; soft pills in docs/08, D-046). 48px tall for one line; a label
// twice as long (Tamil, Hindi) wraps to a second line instead of being clipped. Hover styles in
// Tailwind 4 only apply on devices that can hover, so they don't stick on phones.
const base =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-pill px-[22px] py-2 text-center font-semibold leading-tight transition-[background-color,border-color,transform] duration-200 active:scale-[0.98]'

export const primaryButton = `${base} bg-sun text-ink hover:bg-sun/85`
export const quietButton = `${base} border border-line bg-surface text-fg hover:bg-ground`
