// For the uptime monitor: 200 when the database answers, 503 when it doesn't. Never says why.
export async function healthResponse(pingDatabase: () => Promise<unknown>): Promise<Response> {
  let ok = true
  try {
    await pingDatabase()
  } catch {
    ok = false
  }
  return Response.json({ ok }, { status: ok ? 200 : 503, headers: { 'cache-control': 'no-store' } })
}
