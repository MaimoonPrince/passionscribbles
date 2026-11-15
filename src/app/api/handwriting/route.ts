import { getSavedRecording } from '@/lib/get-recording'

export const dynamic = 'force-dynamic'

// GET /api/handwriting: just the strokes, for the hero to fetch after first paint. Nothing else
// from admin is exposed. 404 until a recording exists (the hero then keeps the blank paper / still).
export async function GET() {
  const recording = await getSavedRecording()
  if (!recording) return Response.json({ error: 'no_recording' }, { status: 404, headers: { 'cache-control': 'no-store' } })
  return Response.json(recording, { headers: { 'cache-control': 'public, max-age=300, stale-while-revalidate=86400' } })
}
