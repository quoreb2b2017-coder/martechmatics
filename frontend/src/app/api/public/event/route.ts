const FORWARDED = [
  'user-agent',
  'x-forwarded-for',
  'x-real-ip',
  'x-vercel-ip-country',
  'cf-ipcountry',
]

/** Same-origin relay, so the page-view beacon stays inside the content security policy. */
export async function POST(request: Request): Promise<Response> {
  const api = (process.env.PAYLOAD_API_URL || 'http://localhost:3000').replace(/\/$/, '')
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  for (const name of FORWARDED) {
    const value = request.headers.get(name)
    if (value) headers[name] = value
  }
  try {
    const body = (await request.text()).slice(0, 4001)
    await fetch(`${api}/api/public/event`, { method: 'POST', headers, body, cache: 'no-store' })
  } catch {
    // Analytics must never affect the reader.
  }
  return new Response(null, { status: 204 })
}
