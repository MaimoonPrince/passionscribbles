import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { ArtPrint } from '@/components/gallery/art-print'
import { getCopy } from '@/content/copy'

afterEach(cleanup)

const image = { src: '/x.webp', width: 900, height: 1200 }
const print = (whatsappNumber: string | null) =>
  render(<ArtPrint id="art-hope" title="Hope" image={image} tape="bg-sun" whatsappNumber={whatsappNumber} words={getCopy('en').gallery} />)

describe('ArtPrint (D-065)', () => {
  it('asks about the piece on WhatsApp, naming only the piece', () => {
    print('919999999999')
    const url = new URL(screen.getByRole('link', { name: 'Ask on WhatsApp: Hope' }).getAttribute('href')!)
    expect(url.origin + url.pathname).toBe('https://wa.me/919999999999')
    expect(url.searchParams.get('text')).toBe('Hello! I would like to ask about “Hope” from Art & Gifts.')
  })

  it('shows no button while Settings has no number', () => {
    print(null)
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.getByRole('button', { name: 'See larger: Hope' })).toBeTruthy()
  })
})
