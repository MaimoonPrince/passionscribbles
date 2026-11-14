// The two button shapes in the whole site (docs/05, section 2.2). Hover styles in Tailwind 4
// only apply on devices that can hover, so they don't stick on phones.
const base =
  'inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-pill px-[22px] font-semibold transition-[background-color,border-color,transform] duration-200 active:scale-[0.98]'

export const primaryButton = `${base} bg-slate text-paper hover:bg-storm`
export const quietButton = `${base} border border-mist bg-paper-2 text-ink hover:border-slate`
