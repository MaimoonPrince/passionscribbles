import { MessageCircle, X } from 'lucide-react'
import Image, { type StaticImageData } from 'next/image'

import { whatsappLink } from '@/lib/whatsapp'

type Props = { id: string; title: string; image: StaticImageData; tape: string; whatsappNumber: string | null; first?: boolean; words: { ask: string; message: string; open: string; close: string } }

// One piece in Art & Gifts (D-065): a paper print taped to the wall, a little crooked until you point at it.
// The larger view is the browser's own popover (Esc, the cross or a tap outside shuts it), so the page
// needs no JavaScript for it. The WhatsApp message names only the piece. No number in Settings, no button.
export function ArtPrint({ id, title, image, tape, whatsappNumber, first = false, words }: Props) {
  const ask = whatsappLink(whatsappNumber, words.message.replace('{title}', title))
  return (
    <li className="group relative mb-7 break-inside-avoid pt-3 sm:mb-9">
      <div className="relative rounded-chip bg-paper p-2 pb-3 text-ink shadow-card group-odd:-rotate-1 group-even:rotate-1 group-hover:rotate-0 group-focus-within:rotate-0 in-data-[motion=full]:transition-[rotate] in-data-[motion=full]:duration-300 sm:p-3 sm:pb-4">
        <span aria-hidden className={`absolute -top-3 left-1/2 z-10 h-6 w-16 -translate-x-1/2 -rotate-3 opacity-90 sm:w-24 ${tape}`} />
        <button type="button" popoverTarget={id} aria-label={`${words.open}: ${title}`} className="block w-full cursor-zoom-in">
          <Image src={image} alt="" loading={first ? 'eager' : 'lazy'} fetchPriority={first ? 'high' : undefined} sizes="(min-width: 1200px) 370px, (min-width: 1024px) 31vw, 46vw" className="h-auto w-full rounded-[6px]" />
        </button>
        <h3 className="mt-3 wrap-break-word px-1 font-semibold leading-snug max-[479px]:text-[0.9375rem]">{title}</h3>
        {ask && (
          <a
            href={ask}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${words.ask}: ${title}`}
            className="mt-2.5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-pill bg-sun px-3 py-2 text-center text-[0.9375rem] font-semibold leading-tight text-ink hover:underline"
          >
            <MessageCircle aria-hidden className="size-[18px] shrink-0 max-[479px]:hidden" />
            {words.ask}
          </a>
        )}
      </div>
      <div id={id} popover="auto" role="dialog" aria-label={title} className="m-auto rounded-card bg-paper p-3 text-ink backdrop:bg-night/80">
        <Image src={image} alt={title} sizes="(min-width: 900px) 800px, 92vw" className="h-auto max-h-[78svh] w-auto max-w-[min(88vw,800px)] rounded-chip" />
        <div className="flex items-center justify-between gap-4 pl-1 pt-3">
          <p className="font-semibold">{title}</p>
          <button type="button" popoverTarget={id} popoverTargetAction="hide" aria-label={words.close} className="grid size-11 shrink-0 place-items-center rounded-pill bg-cream">
            <X aria-hidden className="size-5" />
          </button>
        </div>
      </div>
    </li>
  )
}
