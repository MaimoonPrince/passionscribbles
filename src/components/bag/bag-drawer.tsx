'use client'

import { X } from 'lucide-react'
import { useEffect, useRef, useState, type ComponentProps, type MouseEvent } from 'react'

import { BagContents } from '@/components/bag/bag-contents'
import { quietButton } from '@/components/ui/button-styles'
import { BAG_OPEN_EVENT } from '@/lib/bag/browser'

// The bag drawer (docs/05 8.1). A native modal <dialog>: the browser keeps focus inside it, makes the
// page behind inert, and closes it with Esc. It opens after "Add to bag"; the header's bag button is a
// plain link to /bag, so the bag works without JavaScript too.
export function BagDrawer(props: ComponentProps<typeof BagContents>) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const show = () => {
      dialog.current?.showModal()
      setOpen(true)
    }
    window.addEventListener(BAG_OPEN_EVENT, show)
    return () => window.removeEventListener(BAG_OPEN_EVENT, show)
  }, [])

  // A click on the dimmed backdrop (the dialog itself) or on a link inside closes the drawer.
  const onClick = (e: MouseEvent<HTMLDialogElement>) => {
    const target = e.target as Element
    if (target === dialog.current || target.closest('a')) dialog.current?.close()
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="bag-drawer-title"
      data-lenis-prevent
      onClose={() => setOpen(false)}
      onClick={onClick}
      className="fixed inset-y-3 left-auto right-3 m-0 h-auto max-h-none w-[min(420px,calc(100vw-24px))] max-w-none overflow-y-auto rounded-card border border-line bg-surface p-0 text-fg shadow-card backdrop:bg-night/60"
    >
      <div className="grid gap-6 p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 id="bag-drawer-title" className="text-2xl font-extrabold">{props.words.title}</h2>
          <button type="button" className={quietButton} onClick={() => dialog.current?.close()}>
            <X aria-hidden className="size-[18px] shrink-0" />
            {props.words.close}
          </button>
        </div>
        {open && <BagContents {...props} />}
      </div>
    </dialog>
  )
}
