'use client'

// A segmented control (radio group) for the buy box: Hard copy | PDF, Straight | Slanting | Both.
type Props<T extends string> = { label: string; options: { value: T; label: string }[]; value: T | null; onChange: (v: T) => void }

export function Segmented<T extends string>({ label, options, value, onChange }: Props<T>) {
  return (
    <fieldset>
      <legend className="label mb-2 text-storm">{label}</legend>
      <div className="flex flex-wrap gap-1 rounded-card border border-mist bg-paper p-1">
        {options.map((o) => (
          <label
            key={o.value}
            className={`min-h-11 flex-1 cursor-pointer rounded-pill px-3 py-2 text-center font-semibold leading-tight transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-crystal ${value === o.value ? 'bg-slate text-paper' : 'text-ink'}`}
          >
            <input type="radio" className="sr-only" name={label} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
