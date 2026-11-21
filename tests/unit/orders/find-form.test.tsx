import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { FindForm } from '@/components/order/find-form'
import { getCopy } from '@/content/copy'

const w = getCopy('hi').find
let reply: { status: number; body: unknown } = { status: 200, body: { ok: true } }

beforeEach(() => {
  reply = { status: 200, body: { ok: true } }
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(reply.body), { status: reply.status })))
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('FindForm', () => {
  it('sends the email and the page language, then shows the same message whatever the answer', async () => {
    render(<FindForm lang="hi" words={w} />)
    fireEvent.change(screen.getByLabelText(w.email), { target: { value: 'priya@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: w.submit }))
    expect(await screen.findByText(w.done)).toBeTruthy()
    const [url, init] = vi.mocked(fetch).mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('/api/orders/find')
    expect(JSON.parse(String(init.body))).toEqual({ email: 'priya@example.com', language: 'hi' })
    expect(screen.queryByLabelText(w.email)).toBeNull()
  })

  it('says to wait when there were too many tries', async () => {
    reply = { status: 429, body: { error: 'rate_limited' } }
    render(<FindForm lang="hi" words={w} />)
    fireEvent.change(screen.getByLabelText(w.email), { target: { value: 'priya@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: w.submit }))
    expect(await screen.findByText(w.rateLimited)).toBeTruthy()
  })

  it('asks for a real email address on a 400, keeping the form', async () => {
    reply = { status: 400, body: { error: 'invalid_request' } }
    render(<FindForm lang="hi" words={w} />)
    fireEvent.change(screen.getByLabelText(w.email), { target: { value: 'priya@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: w.submit }))
    expect(await screen.findByText(w.invalid)).toBeTruthy()
    expect(screen.getByLabelText(w.email)).toBeTruthy()
  })
})
