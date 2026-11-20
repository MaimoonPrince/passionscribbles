import { describe, expect, it } from 'vitest'

import { batchesWrite, batchesRead, coursesRead, coursesWrite } from '@/access/courses'
import { seatsLeft, validateTime } from '@/lib/catalogue/batches'

const req = (user: { id: number; role: 'owner' | 'editor' | 'fulfilment' } | null) => ({ req: { user } }) as never

describe('courses and batches access', () => {
  it('visitors see only published courses and batches; staff see all', () => {
    for (const read of [coursesRead, batchesRead]) {
      expect(read(req(null))).toEqual({ published: { equals: true } })
      expect(read(req({ id: 3, role: 'fulfilment' }))).toBe(true)
    }
  })

  it('owners and editors manage them; fulfilment and visitors cannot', () => {
    for (const write of [coursesWrite, batchesWrite]) {
      expect(write(req({ id: 1, role: 'owner' }))).toBe(true)
      expect(write(req({ id: 2, role: 'editor' }))).toBe(true)
      expect(write(req({ id: 3, role: 'fulfilment' }))).toBe(false)
      expect(write(req(null))).toBe(false)
    }
  })
})

describe('seatsLeft', () => {
  it('is the seat limit minus seats taken', () => {
    expect(seatsLeft({ seatLimit: 12, seatsTaken: 8 })).toEqual({ left: 4, full: false })
  })

  it('is full at the limit, and never negative if over-filled by hand', () => {
    expect(seatsLeft({ seatLimit: 12, seatsTaken: 12 })).toEqual({ left: 0, full: true })
    expect(seatsLeft({ seatLimit: 12, seatsTaken: 14 })).toEqual({ left: 0, full: true })
  })

  it('treats missing seats taken as none taken', () => {
    expect(seatsLeft({ seatLimit: 10, seatsTaken: null })).toEqual({ left: 10, full: false })
  })
})

describe('validateTime (24-hour HH:MM, India time)', () => {
  it.each(['18:30', '06:00', '00:00', '23:59'])('accepts %s', (v) => expect(validateTime(v)).toBe(true))
  it.each(['6:30 pm', '24:00', '18:60', '1830', ''])('refuses %s', (v) => expect(validateTime(v)).toBe('24-hour time, e.g. 18:30'))
})
