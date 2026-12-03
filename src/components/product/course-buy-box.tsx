'use client'

import { Check } from 'lucide-react'
import { useRef, useState } from 'react'

import { BottomBar } from '@/components/product/bottom-bar'
import { primaryButton } from '@/components/ui/button-styles'

type Row = { id: number | string; days: string; time: string; mode: string; starts: string; seats: string; full: boolean }
type Words = { batchLabel: string; addToBag: string; soon: string; toConfirm: string; noBatch: string }
type Props = { fee: string; feeNote: string | null; workbookLine: string | null; rows: Row[]; promises: string[]; words: Words }

// The course buy box (docs/05 7.3): fee, the compulsory workbook, and a batch picker where a full
// batch is disabled and says "Full". "Add to bag" is wired in R5.
export function CourseBuyBox({ fee, feeNote, workbookLine, rows, promises, words }: Props) {
  const firstOpen = rows.find((r) => !r.full)?.id ?? null
  const [batch, setBatch] = useState<Row['id'] | null>(firstOpen)
  const button = useRef<HTMLButtonElement>(null)

  return (
    <div className="grid gap-5 rounded-card border border-line bg-surface p-5 shadow-card">
      <div>
        <p className="text-2xl font-extrabold tabular-nums">{fee}</p>
        {feeNote && <p className="text-[0.8125rem] font-semibold text-fg-2">{feeNote}</p>}
        {workbookLine && <p className="mt-2 text-fg-2">{workbookLine}</p>}
      </div>

      <fieldset>
        <legend className="label mb-2 text-fg-2">{words.batchLabel}</legend>
        {rows.length === 0 ? (
          <p className="rounded-chip border border-dashed border-line p-3 text-fg-2">{words.noBatch}</p>
        ) : (
          <div className="grid gap-2">
            {rows.map((r) => (
              <label
                key={r.id}
                className={`grid cursor-pointer gap-0.5 rounded-chip border p-3 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blue ${batch === r.id ? 'border-blue bg-ground' : 'border-line'} ${r.full ? 'cursor-not-allowed text-fg-2' : ''}`}
              >
                <input type="radio" className="sr-only" name="batch" value={String(r.id)} disabled={r.full} checked={batch === r.id} onChange={() => setBatch(r.id)} />
                <span className="font-semibold">{r.days} · {r.time}</span>
                <span className={r.full ? '' : 'text-fg-2'}>{r.mode} · {r.starts}</span>
                <span className={`font-semibold ${r.full ? '' : 'text-fg-2'}`}>{r.seats}</span>
              </label>
            ))}
          </div>
        )}
      </fieldset>

      <div>
        <button ref={button} type="button" disabled className={`${primaryButton} w-full disabled:cursor-not-allowed disabled:opacity-60`}>
          {words.addToBag}
        </button>
        <p className="mt-2 text-sm text-fg-2">{words.soon}</p>
      </div>

      {promises.length > 0 && (
        <ul className="grid gap-2">
          {promises.map((p, i) => (
            <li key={i} className="flex gap-2">
              <Check aria-hidden className="mt-0.5 size-5 shrink-0 text-fg-2" />
              <span className="min-w-0">{p}</span>
            </li>
          ))}
        </ul>
      )}
      <BottomBar watch={button} price={fee} label={words.addToBag} disabled />
    </div>
  )
}
