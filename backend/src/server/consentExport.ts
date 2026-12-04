import type { Endpoint } from 'payload'

import { hasRole } from '@/access'

const COLUMNS = [
  'createdAt',
  'receipt',
  'action',
  'version',
  'analytics',
  'advertising',
  'gpc',
  'path',
  'device',
  'country',
] as const

/** Consent records as CSV, for editors and administrators. */
export const consentExport: Endpoint = {
  path: '/consent-export',
  method: 'get',
  handler: async (req) => {
    if (!hasRole(req.user as never, 'admin', 'editor'))
      return Response.json({ message: 'Not allowed.' }, { status: 403 })
    const { docs } = await req.payload.find({
      collection: 'consent-records',
      sort: '-createdAt',
      limit: 50_000,
      depth: 0,
      overrideAccess: true,
    })
    const cell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const rows = docs.map((d) => COLUMNS.map((c) => cell(d[c])).join(','))
    return new Response([COLUMNS.join(','), ...rows].join('\r\n'), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="consent-records.csv"',
        'Cache-Control': 'no-store',
      },
    })
  },
}
