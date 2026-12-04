import Link from 'next/link'
import type { AdminViewServerProps, Payload } from 'payload'
import React from 'react'

import { PRIVACY_KINDS } from '@/lib/privacy'

import { AdminPage, Ranked, requireEditor, Stat } from './ui'

const RANGES = [7, 30, 90]
const RECORD_CAP = 20_000
const ACTION_LABELS = {
  'accept-all': 'Accepted all',
  'reject-all': 'Rejected all',
  custom: 'Custom choice',
  withdraw: 'Withdrew consent',
} as const

export const PrivacyView = async (props: AdminViewServerProps) => {
  const allowed = requireEditor(props, '/admin/privacy')
  const wanted = Number(props.searchParams?.days)
  const days = RANGES.includes(wanted) ? wanted : 30
  return (
    <AdminPage
      props={props}
      allowed={allowed}
      title="Privacy and consent"
      intro="Cookie choices made on the site, and requests about personal data. No IP addresses are stored."
    >
      {allowed ? await report(props.initPageResult.req.payload, days) : null}
    </AdminPage>
  )
}

async function report(payload: Payload, days: number) {
  const now = Date.now()
  const opts = { overrideAccess: true, depth: 0 } as const
  const [records, requests] = await Promise.all([
    payload.find({
      collection: 'consent-records',
      where: { createdAt: { greater_than_equal: new Date(now - days * 86_400_000).toISOString() } },
      sort: '-createdAt',
      limit: RECORD_CAP,
      ...opts,
    }),
    payload.find({
      collection: 'inquiries',
      where: {
        and: [{ kind: { in: [...PRIVACY_KINDS] } }, { status: { in: ['new', 'in-progress'] } }],
      },
      sort: 'createdAt',
      limit: 50,
      ...opts,
    }),
  ])
  const docs = records.docs
  const count = (test: (d: (typeof docs)[number]) => unknown) => docs.filter(test).length
  const rate = (n: number) => (docs.length ? `${Math.round((n / docs.length) * 100)}%` : 'No data')
  return (
    <>
      <div className="mm-bar">
        <nav className="mm-tabs" aria-label="Date range">
          {RANGES.map((r) => (
            <Link
              key={r}
              href={`/admin/privacy?days=${r}`}
              aria-current={r === days ? 'page' : undefined}
            >
              {r} days
            </Link>
          ))}
        </nav>
        <a className="mm-btn mm-btn--quiet" href="/api/consent-export" download>
          Export consent CSV
        </a>
      </div>
      {records.totalDocs > docs.length ? (
        <p className="mm-note">Figures use the most recent 20,000 choices.</p>
      ) : null}
      <div className="mm-stats">
        <Stat label="Choices" value={records.totalDocs.toLocaleString('en-US')} icon="shield" />
        <Stat label="Analytics allowed" value={rate(count((d) => d.analytics))} icon="chart" />
        <Stat
          label="Rejected all"
          value={rate(count((d) => d.action === 'reject-all'))}
          icon="alert"
        />
        <Stat label="Withdrawn" value={count((d) => d.action === 'withdraw')} icon="logout" />
        <Stat label="Privacy signal (GPC)" value={count((d) => d.gpc)} icon="check" />
        <Stat label="Open requests" value={requests.totalDocs} icon="mail" />
      </div>
      <section className="mm-card">
        <h2>Open privacy requests</h2>
        {requests.docs.length ? (
          <table className="mm-table">
            <thead>
              <tr>
                <th>Request</th>
                <th>Status</th>
                <th>Waiting</th>
              </tr>
            </thead>
            <tbody>
              {requests.docs.map((r) => {
                const age = Math.floor((now - new Date(r.createdAt).getTime()) / 86_400_000)
                return (
                  <tr key={r.id}>
                    <td>
                      <Link href={`/admin/collections/inquiries/${r.id}`}>{r.subject}</Link>
                    </td>
                    <td>
                      <span className="mm-badge">{r.status === 'new' ? 'New' : 'In progress'}</span>
                    </td>
                    <td>
                      <span className="mm-badge" data-status={age > 25 ? 'failed' : undefined}>
                        {age} {age === 1 ? 'day' : 'days'}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        ) : (
          <p className="mm-muted">No open requests. Answer new ones within 30 days.</p>
        )}
      </section>
      <div className="mm-grid mm-grid--wide">
        <Ranked
          title="Choices by type"
          unit="choices"
          rows={Object.entries(ACTION_LABELS).map(([key, label]): [string, number] => [
            label,
            count((d) => d.action === key),
          ])}
        />
        <section className="mm-card">
          <h2>Latest choices</h2>
          {docs.length ? (
            <table className="mm-table">
              <thead>
                <tr>
                  <th>When (UTC)</th>
                  <th>Choice</th>
                  <th>Analytics</th>
                  <th>Reference</th>
                </tr>
              </thead>
              <tbody>
                {docs.slice(0, 10).map((d) => (
                  <tr key={d.id}>
                    <td>{d.createdAt.slice(0, 16).replace('T', ' ')}</td>
                    <td>{ACTION_LABELS[d.action]}</td>
                    <td>{d.analytics ? 'Allowed' : 'Refused'}</td>
                    <td>
                      <Link href={`/admin/collections/consent-records/${d.id}`}>
                        {d.receipt.slice(0, 8)}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="mm-muted">No choices recorded in this period.</p>
          )}
        </section>
      </div>
    </>
  )
}
