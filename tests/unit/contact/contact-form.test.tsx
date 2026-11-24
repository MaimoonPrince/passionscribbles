import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ContactForm } from '@/components/contact/contact-form'
import { getCopy } from '@/content/copy'

vi.mock('next/script', () => ({ default: () => null }))

const w = getCopy('ta').contact
let reply = { status: 200, body: { ok: true } as unknown }
beforeEach(() => {
  reply = { status: 200, body: { ok: true } }
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(reply.body), { status: reply.status })))
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const fill = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })

// The contact form (plan R7 step 10), in Tamil.
describe('ContactForm', () => {
  it('shows the Turnstile widget with the site key and the page language', () => {
    const { container } = render(<ContactForm lang="ta" siteKey="site-key-1" words={w} />)
    const widget = container.querySelector('.cf-turnstile')
    expect(widget?.getAttribute('data-sitekey')).toBe('site-key-1')
    expect(widget?.getAttribute('data-language')).toBe('ta')
  })

  it('asks for an email or a phone before sending anything', async () => {
    render(<ContactForm lang="ta" siteKey="k" words={w} />)
    fill(w.name, 'Priya')
    fill(w.message, 'Is there an evening batch?')
    fireEvent.submit(screen.getByRole('button', { name: w.send }).closest('form')!)
    expect(screen.getByRole('alert').textContent).toBe(w.needContact)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('sends the fields, the language and the hidden trap field to /api/contact, then thanks them', async () => {
    render(<ContactForm lang="ta" siteKey="k" words={w} />)
    fill(w.name, 'Priya')
    fill(w.email, 'priya@example.com')
    fill(w.message, 'Is there an evening batch?')
    fireEvent.submit(screen.getByRole('button', { name: w.send }).closest('form')!)
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe(w.done))
    const [url, init] = vi.mocked(fetch).mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/contact')
    expect(JSON.parse(String(init.body))).toMatchObject({ kind: 'general', name: 'Priya', email: 'priya@example.com', phone: '', language: 'ta', website: '' })
  })

  it('a failed spam check says so in plain words', async () => {
    reply = { status: 403, body: { error: 'turnstile_failed' } }
    render(<ContactForm lang="ta" siteKey="k" words={w} />)
    fill(w.name, 'Priya')
    fill(w.phone, '9876543210')
    fill(w.message, 'Is there an evening batch?')
    fireEvent.submit(screen.getByRole('button', { name: w.send }).closest('form')!)
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe(w.checkFailed))
  })
})
