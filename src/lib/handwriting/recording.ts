import { z } from 'zod'

// A recording of real handwriting (docs/05 section 4.1). x and y are 0–1 against the recorder
// canvas, t is milliseconds from the first point, p is pen pressure 0–1 (0.5 when the device has none).
const Point = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  t: z.number().min(0),
  p: z.number().min(0).max(1),
})

const RecordingSchema = z.object({
  version: z.literal(1),
  width: z.number().positive(),
  height: z.number().positive(),
  strokes: z.array(z.array(Point).min(1).max(5000)).min(1).max(300),
  placeholder: z.boolean().optional(),
})

export type Point = z.infer<typeof Point>
export type Stroke = Point[]
export type Recording = z.infer<typeof RecordingSchema>

export function parseRecording(input: unknown): { ok: true; recording: Recording } | { ok: false } {
  const parsed = RecordingSchema.safeParse(input)
  return parsed.success ? { ok: true, recording: parsed.data } : { ok: false }
}

// Height ÷ width of the recorder canvas. Distances are measured in canvas widths, with vertical
// movement scaled by this, so a recording keeps its shape however it is displayed.
export const aspectOf = (r: Pick<Recording, 'width' | 'height'>) => r.height / r.width
