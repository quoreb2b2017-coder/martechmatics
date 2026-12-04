import Link from 'next/link'
import type { AdminViewServerProps } from 'payload'
import React from 'react'

import { AdminPage, DailyChart, loadTraffic, Ranked, requireEditor, Stat } from './ui'

const RANGES = [7, 30, 90]

export const AnalyticsView = async (props: AdminViewServerProps) => {
  const allowed = requireEditor(props, '/admin/analytics')
  const wanted = Number(props.searchParams?.days)
  const days = RANGES.includes(wanted) ? wanted : 30
  return (
    <AdminPage
      props={props}
      allowed={allowed}
      title="Analytics"
      intro="First-party page views from readers who accepted analytics cookies. Real traffic is higher."
    >
      {allowed ? <Report payload={props.initPageResult.req.payload} days={days} /> : null}
    </AdminPage>
  )
}

async function Report({
  payload,
  days,
}: {
  payload: AdminViewServerProps['payload']
  days: number
}) {
  const t = await loadTraffic(payload, days)
  const since = { createdAt: { greater_than_equal: t.start } }
  const [signups, inquiries] = await Promise.all([
    payload.count({ collection: 'subscribers', where: since, overrideAccess: true }),
    payload.count({ collection: 'inquiries', where: since, overrideAccess: true }),
  ])
  return (
    <>
      <nav className="mm-tabs" aria-label="Date range">
        {RANGES.map((r) => (
          <Link
            key={r}
            href={`/admin/analytics?days=${r}`}
            aria-current={r === days ? 'page' : undefined}
          >
            {r} days
          </Link>
        ))}
      </nav>
      {t.truncated ? (
        <p className="mm-note">
          Showing the most recent 50,000 views. Everything except the total views figure uses that
          sample.
        </p>
      ) : null}
      <div className="mm-stats">
        <Stat label="Page views" value={t.views.toLocaleString('en-US')} icon="chart" />
        <Stat label="Visitors" value={t.visitors.toLocaleString('en-US')} icon="people" />
        <Stat label="Sessions" value={t.sessions.toLocaleString('en-US')} icon="site" />
        <Stat label="Newsletter signups" value={signups.totalDocs} icon="mail" />
        <Stat label="Form messages" value={inquiries.totalDocs} icon="pen" />
      </div>
      <DailyChart title="Page views per day" days={t.daily} />
      <div className="mm-grid">
        <Ranked title="Top pages" rows={t.pages} />
        <Ranked title="Channels" rows={t.channels} />
        <Ranked title="Sources" rows={t.sources} />
        <Ranked title="Campaigns" rows={t.campaigns} />
        <Ranked title="Devices" rows={t.devices} />
        <Ranked title="Countries" rows={t.countries} />
      </div>
    </>
  )
}
