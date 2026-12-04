import type { Payload } from 'payload'

import { getPayloadClient } from '@/lib/payload'
import { clientKey, rateLimit } from '@/lib/rateLimit'
import { channelOf, deviceOf } from '@/lib/studio'

const UUID = /^[0-9a-f-]{36}$/i
const short = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const ACTIONS = ['accept-all', 'reject-all', 'custom', 'withdraw'] as const
const countryOf = (request: Request) => {
  const c = request.headers.get('x-vercel-ip-country') || request.headers.get('cf-ipcountry')
  return c && /^[A-Z]{2}$/.test(c) ? c : undefined
}
const none = () => new Response(null, { status: 204 })

const DAY = 86_400_000
let prunedAt = 0

/** Enforces the retention periods in the cookie policy, at most every six hours. */
async function prune(payload: Payload) {
  if (Date.now() - prunedAt < DAY / 4) return
  prunedAt = Date.now()
  const before = (days: number) => ({
    createdAt: { less_than: new Date(Date.now() - days * DAY).toISOString() },
  })
  await payload.delete({ collection: 'site-events', where: before(395), overrideAccess: true })
  await payload.delete({ collection: 'consent-records', where: before(730), overrideAccess: true })
}

/** Stores proof of a cookie choice and, on refusal, erases that visitor's page views. */
async function recordConsent(request: Request, body: Record<string, unknown>, device: string) {
  if (!rateLimit(`consent:${clientKey(request.headers)}`, 20, 10 * 60_000).ok) return
  const payload = await getPayloadClient()
  // Erasure comes first so a problem with the record can never block it.
  const forget = short(body.forget, 36)
  if (body.analytics !== true && UUID.test(forget))
    await payload.delete({
      collection: 'site-events',
      where: { visitor: { equals: forget } },
      overrideAccess: true,
    })
  const receipt = short(body.receipt, 36)
  const action = ACTIONS.find((a) => a === body.action)
  const path = short(body.path, 300).split(/[?#]/)[0]
  if (!UUID.test(receipt) || !action || !path.startsWith('/')) return
  const gpc = body.gpc === true
  await payload.create({
    collection: 'consent-records',
    data: {
      receipt,
      action,
      version: Math.trunc(Number(body.version)) || 0,
      analytics: body.analytics === true,
      advertising: body.ads === true && !gpc,
      gpc,
      path,
      device,
      country: countryOf(request),
    },
    overrideAccess: true,
  })
  await prune(payload)
}

/** Records one consented page view. Always answers 204 so it can never break a page. */
export async function POST(request: Request): Promise<Response> {
  if (!rateLimit(`event:${clientKey(request.headers)}`, 120, 60_000).ok) return none()
  const device = deviceOf(request.headers.get('user-agent') ?? '')
  if (!device) return none()

  let body: Record<string, unknown>
  try {
    const raw = await request.text()
    if (raw.length > 4000) return none()
    body = JSON.parse(raw) as Record<string, unknown>
  } catch {
    return none()
  }
  if (!body || typeof body !== 'object') return none()
  if (body.kind === 'consent') {
    try {
      await recordConsent(request, body, device)
    } catch (error) {
      console.error('Consent not recorded', String(error))
    }
    return none()
  }
  const visitor = short(body.visitor, 36)
  const session = short(body.session, 36)
  const path = short(body.path, 300).split(/[?#]/)[0]
  if (body.consent !== true || !UUID.test(visitor) || !UUID.test(session) || !path.startsWith('/'))
    return none()

  const referrer = short(body.referrerHost, 120)
  const source = short(body.utmSource, 80)
  const payload = await getPayloadClient()
  try {
    await payload.create({
      collection: 'site-events',
      data: {
        path,
        visitor,
        session,
        source: source || referrer || 'direct',
        channel: channelOf(source, short(body.utmMedium, 80), referrer),
        campaign: short(body.utmCampaign, 120) || undefined,
        device,
        country: countryOf(request),
      },
      overrideAccess: true,
    })
    await prune(payload)
  } catch (error) {
    payload.logger.error({ msg: 'Page view not recorded', error: String(error) })
  }
  return none()
}
