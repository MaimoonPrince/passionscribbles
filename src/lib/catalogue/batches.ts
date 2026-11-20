// Seats left in a batch. Until enrolments exist (R5), seats taken is typed in admin by hand.
export function seatsLeft(batch: { seatLimit: number; seatsTaken?: number | null }) {
  const left = Math.max(0, batch.seatLimit - (batch.seatsTaken ?? 0))
  return { left, full: left === 0 }
}

// Batch times are India time, written 24-hour (shown to visitors abroad in their own time later).
export const validateTime = (v: string | null | undefined): true | string =>
  typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? true : '24-hour time, e.g. 18:30'
