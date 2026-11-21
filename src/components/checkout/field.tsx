import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'

// Large, one-column fields (docs/05 8.1 step 2). A field the server refused is marked aria-invalid.
export const inputClass =
  'min-h-12 w-full rounded-chip border border-mist bg-paper px-4 text-ink aria-[invalid=true]:border-ink aria-[invalid=true]:border-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-crystal'

type Common = { name: string; label: string; hint?: string; invalid: boolean }
const idOf = (name: string) => `f-${name.replace('.', '-')}`

function Shell({ name, label, hint, children }: Omit<Common, 'invalid'> & { children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={idOf(name)} className="font-semibold">{label}</label>
      {children}
      {hint && <p id={`${idOf(name)}-hint`} className="text-sm text-storm">{hint}</p>}
    </div>
  )
}

export function Field({ name, label, hint, invalid, ...input }: Common & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Shell name={name} label={label} hint={hint}>
      <input id={idOf(name)} name={name} aria-invalid={invalid} aria-describedby={hint ? `${idOf(name)}-hint` : undefined} className={inputClass} {...input} />
    </Shell>
  )
}

export function SelectField({ name, label, hint, invalid, children, ...select }: Common & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <Shell name={name} label={label} hint={hint}>
      <select id={idOf(name)} name={name} aria-invalid={invalid} className={inputClass} {...select}>
        {children}
      </select>
    </Shell>
  )
}
