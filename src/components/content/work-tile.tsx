'use client'

import { X } from 'lucide-react'
import Image from 'next/image'
import { useRef } from 'react'

// One picture of a student's work (D-056). Opens larger in a native <dialog>: Esc or the close button
// shuts it, and the browser returns focus to the picture.
export function WorkTile({ url, alt, caption, openLabel, closeLabel }: { url: string; alt: string; caption: string; openLabel: string; closeLabel: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <figure className="mb-4 break-inside-avoid">
      <button type="button" onClick={() => dialog.current?.showModal()} aria-label={`${openLabel}: ${alt}`} className="relative block aspect-[4/5] w-full overflow-hidden rounded-card bg-surface shadow-card">
        <Image src={url} alt="" fill unoptimized sizes="(min-width: 1024px) 380px, 50vw" className="object-cover transition-transform duration-300 hover:scale-[1.03]" />
      </button>
      {caption && <figcaption className="mt-2 text-[0.9375rem] text-fg-2">{caption}</figcaption>}
      <dialog
        ref={dialog}
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        className="m-auto w-[min(92vw,900px)] rounded-card bg-surface p-0 text-fg backdrop:bg-night/80"
      >
        <div className="relative aspect-[4/5] max-h-[80vh] w-full">
          <Image src={url} alt={alt} fill unoptimized sizes="900px" className="object-contain" />
        </div>
        <div className="flex items-center justify-between gap-4 p-4">
          <p className="text-[0.9375rem]">{caption}</p>
          <button type="button" onClick={() => dialog.current?.close()} aria-label={closeLabel} className="grid size-11 place-items-center rounded-pill bg-ground">
            <X aria-hidden className="size-5" />
          </button>
        </div>
      </dialog>
    </figure>
  )
}
