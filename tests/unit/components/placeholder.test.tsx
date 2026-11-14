import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Placeholder } from '@/components/placeholder'

describe('Placeholder (docs/05 section 9)', () => {
  it('says what goes here and at what ratio', () => {
    render(<Placeholder label="Workbook cover" ratio="4:3" />)
    expect(screen.getByRole('img', { name: 'Workbook cover · 4:3' })).toBeTruthy()
    expect(screen.getByText('Workbook cover · 4:3')).toBeTruthy()
  })

  it('is marked so the launch check can find every one still live', () => {
    const { container } = render(<Placeholder label="Portrait of Maimoon" ratio="4:5" />)
    const box = container.querySelector('[data-placeholder]')
    expect(box?.getAttribute('data-placeholder')).toBe('Portrait of Maimoon')
  })

  it('takes the shape of the image it stands in for, without inline styles', () => {
    const { container } = render(<Placeholder label="Student's page" ratio="3:2" />)
    const box = container.querySelector('[data-placeholder]') as HTMLElement
    expect(box.className).toContain('aspect-[3/2]')
    expect(box.getAttribute('style')).toBeNull()
  })
})
