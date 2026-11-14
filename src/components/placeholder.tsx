import { Pencil } from 'lucide-react'

// The one placeholder for every missing image (docs/05 section 9): ruled paper-2, a dashed mist
// border, a pencil and a 13px label saying what goes here. `data-placeholder` lets
// `pnpm launch:check` find every one still live.
const RATIOS = {
  '4:3': 'aspect-[4/3]',
  '4:5': 'aspect-[4/5]',
  '3:2': 'aspect-[3/2]',
  '1:1': 'aspect-square',
} as const

type Props = { label: string; ratio: keyof typeof RATIOS; className?: string }

export function Placeholder({ label, ratio, className = '' }: Props) {
  const text = `${label} · ${ratio}`
  return (
    <div
      role="img"
      aria-label={text}
      data-placeholder={label}
      className={`ruled flex items-end overflow-hidden rounded-card border border-dashed border-mist bg-paper-2 p-3.5 ${RATIOS[ratio]} ${className}`}
    >
      <span className="inline-flex items-center gap-2 rounded-chip bg-paper-2 px-1.5 py-0.5 text-[0.8125rem] font-semibold text-storm">
        <Pencil aria-hidden className="size-4 text-haze" />
        {text}
      </span>
    </div>
  )
}
