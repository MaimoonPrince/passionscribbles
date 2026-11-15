import { describe, expect, it } from 'vitest'

import { handwritingRead, handwritingUpdate } from '@/access/handwriting'
import { MAX_RECORDING_BYTES, validateRecordingField } from '@/lib/handwriting/storage'

const req = (user: { id: number; role: 'owner' | 'editor' | 'fulfilment' } | null) => ({ req: { user } }) as never

describe('Handwriting access', () => {
  it('owners and editors can save a recording', () => {
    expect(handwritingUpdate(req({ id: 1, role: 'owner' }))).toBe(true)
    expect(handwritingUpdate(req({ id: 2, role: 'editor' }))).toBe(true)
  })

  it('fulfilment staff and visitors cannot', () => {
    expect(handwritingUpdate(req({ id: 3, role: 'fulfilment' }))).toBe(false)
    expect(handwritingUpdate(req(null))).toBe(false)
  })

  it('the admin entry is staff-only; the public gets the strokes through /api/handwriting', () => {
    expect(handwritingRead(req({ id: 3, role: 'fulfilment' }))).toBe(true)
    expect(handwritingRead(req(null))).toBe(false)
  })
})

describe('validateRecordingField', () => {
  const good = { version: 1, width: 1000, height: 400, strokes: [[{ x: 0.1, y: 0.2, t: 0, p: 0.5 }]] }

  it('accepts a well-formed recording, or nothing', () => {
    expect(validateRecordingField(good)).toBe(true)
    expect(validateRecordingField(null)).toBe(true)
    expect(validateRecordingField(undefined)).toBe(true)
  })

  it('refuses anything that is not a recording', () => {
    expect(validateRecordingField({ hello: 'world' })).toBe('This is not a handwriting recording.')
  })

  it('refuses a recording over 40 KB', () => {
    const many = Array.from({ length: 3000 }, (_, i) => ({ x: (i % 100) / 100, y: 0.5, t: i, p: 0.5 }))
    const big = { ...good, strokes: [many] }
    expect(JSON.stringify(big).length).toBeGreaterThan(MAX_RECORDING_BYTES)
    expect(validateRecordingField(big)).toMatch(/too large/)
  })
})
