import { DefaultTemplate } from '@payloadcms/next/templates'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import type { AdminViewServerProps, Payload } from 'payload'
import React, { type ReactNode } from 'react'

import { hasRole } from '@/access'

import { AdminIcon, type IconName } from './icons'

/** Custom views are public in Payload unless they check, so every view calls this first. */
export function requireEditor(props: AdminViewServerProps, path: string): boolean {
  const { user } = props.initPageResult.req
  if (!user) redirect(`/admin/login?redirect=${encodeURIComponent(path)}`)
  return hasRole(user, 'admin', 'editor')
}

export function AdminPage({
  props,
  title,
  intro,
  allowed,
  children,
}: {
  props: AdminViewServerProps
  title: string
  intro: string
  allowed: boolean
  children: ReactNode
}) {
  const { req, permissions, visibleEntities, locale } = props.initPageResult
  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={locale}
      params={props.params}
      payload={req.payload}
      permissions={permissions}
      req={req}
      searchParams={props.searchParams}
      user={req.user ?? undefined}
      viewActions={req.payload.config.admin.components?.actions}
      visibleEntities={visibleEntities}
    >
      <div className="mm-page">
        <header>
          <h1>{title}</h1>
          <p className="mm-muted">{intro}</p>
        </header>
        {allowed ? children : <p>This page is for editors and administrators.</p>}
      </div>
    </DefaultTemplate>
  )
}

export function Stat({
  label,
  value,
  href,
  icon,
}: {
  label: string
  value: ReactNode
  href?: string
  icon?: IconName
}) {
  const inner = (
    <>
      {icon ? (
        <span className="mm-stat__icon">
          <AdminIcon name={icon} />
        </span>
      ) : null}
      <span className="mm-stat__label">{label}</span>
      <span className="mm-stat__value">{value}</span>
    </>
  )
  return href ? (
    <Link className="mm-stat" href={href}>
      {inner}
    </Link>
  ) : (
    <div className="mm-stat">{inner}</div>
  )
}

/** Ranked list: every value is labelled directly, with a proportional bar under it. */
export function Ranked({
  title,
  rows,
  unit = 'views',
}: {
  title: string
  rows: [string, number][]
  unit?: string
}) {
  const max = Math.max(1, ...rows.map(([, n]) => n))
  return (
    <section className="mm-card">
      <h2>{title}</h2>
      {rows.length ? (
        <ul className="mm-ranked">
          {rows.map(([name, n]) => (
            <li key={name} title={`${name}: ${n.toLocaleString('en-US')} ${unit}`}>
              <span className="mm-ranked__name">{name}</span>
              <span>{n.toLocaleString('en-US')}</span>
              <i style={{ width: `${(n / max) * 100}%` }} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mm-muted">No data yet.</p>
      )}
    </section>
  )
}

/** Daily columns with hover tooltips, and a table for exact values. */
export function DailyChart({ title, days }: { title: string; days: [string, number][] }) {
  const max = Math.max(1, ...days.map(([, n]) => n))
  return (
    <section className="mm-card">
      <h2>{title}</h2>
      <p className="mm-muted">Highest day: {Math.max(0, ...days.map(([, n]) => n))}</p>
      <div className="mm-chart" aria-hidden="true">
        {days.map(([day, n]) => (
          <div key={day} className="mm-chart__slot" data-tip={`${day}: ${n}`}>
            <i style={{ height: n ? `${Math.max(2, (n / max) * 100)}%` : 0 }} />
          </div>
        ))}
      </div>
      <div className="mm-chart__axis" aria-hidden="true">
        <span>{days[0]?.[0]}</span>
        <span>{days.at(-1)?.[0]}</span>
      </div>
      <details>
        <summary>View as table</summary>
        <table className="mm-table">
          <thead>
            <tr>
              <th>Day (UTC)</th>
              <th>Views</th>
            </tr>
          </thead>
          <tbody>
            {days.map(([day, n]) => (
              <tr key={day}>
                <td>{day}</td>
                <td>{n}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  )
}

const EVENT_CAP = 50_000

export async function loadTraffic(payload: Payload, days: number) {
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)
  const start = new Date(today.getTime() - (days - 1) * 86_400_000)
  const { docs, totalDocs } = await payload.find({
    collection: 'site-events',
    where: { createdAt: { greater_than_equal: start.toISOString() } },
    sort: '-createdAt',
    limit: EVENT_CAP,
    depth: 0,
    overrideAccess: true,
  })
  const daily = new Map<string, number>()
  for (let i = 0; i < days; i++)
    daily.set(new Date(start.getTime() + i * 86_400_000).toISOString().slice(0, 10), 0)
  for (const e of docs) {
    const day = e.createdAt.slice(0, 10)
    daily.set(day, (daily.get(day) ?? 0) + 1)
  }
  const tally = (pick: (e: (typeof docs)[number]) => string | null | undefined) => {
    const counts = new Map<string, number>()
    for (const e of docs) {
      const key = pick(e)
      if (key) counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    return [...counts].sort((a, b) => b[1] - a[1]).slice(0, 10)
  }
  return {
    start: start.toISOString(),
    truncated: totalDocs > docs.length,
    views: totalDocs,
    visitors: new Set(docs.map((e) => e.visitor)).size,
    sessions: new Set(docs.map((e) => e.session)).size,
    daily: [...daily],
    pages: tally((e) => e.path),
    sources: tally((e) => e.source),
    channels: tally((e) => e.channel),
    campaigns: tally((e) => e.campaign),
    devices: tally((e) => e.device),
    countries: tally((e) => e.country),
  }
}
