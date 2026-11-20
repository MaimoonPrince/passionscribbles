import { Fragment } from 'react'

// The promise paragraph, split per word (never per character: that breaks Tamil and Hindi clusters).
// Each word is an invisible layout placeholder with its visible copy on top, so the paragraph never
// changes height when the motion layer fades the copies in (docs/05 section 5). Still by default.
export function WordReveal({ text, className }: { text: string; className?: string }) {
  const words = text.split(/\s+/).filter(Boolean)
  return (
    <p data-words className={className}>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className="relative inline-block">
            <span className="invisible">{w}</span>
            <span data-word className="absolute inset-0 opacity-[var(--p,1)]">
              {w}
            </span>
          </span>
          {i < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </p>
  )
}
