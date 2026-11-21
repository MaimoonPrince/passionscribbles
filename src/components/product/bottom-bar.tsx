'use client'

import { useEffect, useState, type RefObject } from 'react'

import { primaryButton } from '@/components/ui/button-styles'

// Phones only (docs/05 7.3): a fixed bar with the price and "Add to bag" whenever the buy box's own
// button is off screen. Hidden from 1024px, where the buy box is sticky beside the content.
type Props = { watch: RefObject<HTMLElement | null>; price: string; label: string; disabled: boolean; onClick?: () => void }

export function BottomBar({ watch, price, label, disabled, onClick }: Props) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const el = watch.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [watch])

  return (
    <div
      aria-hidden={!show}
      className={`fixed inset-x-0 bottom-0 z-30 flex min-h-16 items-center justify-between gap-3 border-t border-mist bg-paper-2 pb-[env(safe-area-inset-bottom)] pl-[max(16px,env(safe-area-inset-left))] pr-[max(16px,env(safe-area-inset-right))] pt-2 transition-transform duration-300 lg:hidden ${show ? 'translate-y-0' : 'translate-y-full'}`}
    >
      <span className="text-xl font-extrabold tabular-nums">{price}</span>
      <button type="button" className={`${primaryButton} disabled:cursor-not-allowed disabled:opacity-60`} disabled={disabled} onClick={onClick} tabIndex={show ? 0 : -1}>
        {label}
      </button>
    </div>
  )
}
