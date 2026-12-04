import Link from 'next/link'
import type { ServerProps } from 'payload'
import React from 'react'

import { hasRole } from '@/access'
import { WORKFLOW_STATUSES } from '@/lib/constants'
import { PRIVACY_KINDS } from '@/lib/privacy'

import { AdminIcon, type IconName } from './icons'
import { DailyChart, loadTraffic, Stat } from './ui'

const WAITING = ['editorial-review', 'fact-check', 'legal-review', 'approved']

const Quick = ({
  href,
  icon,
  title,
  text,
}: {
  href: string
  icon: IconName
  title: string
  text: string
}) => (
  <Link className="mm-quick" href={href} prefetch={false}>
    <span className="mm-stat__icon">
      <AdminIcon name={icon} />
    </span>
    <span>
      <strong>{title}</strong>
      <small>{text}</small>
    </span>
  </Link>
)

const Hero = ({ name, editor }: { name: string; editor: boolean }) => (
  <div className="mm-hero">
    <div>
      <p>
        {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
      </p>
      <h1>Welcome back, {name}</h1>
      <p>
        {editor
          ? 'Here is what is happening in the newsroom.'
          : 'Pick up a draft or start a new article.'}
      </p>
    </div>
    <div className="mm-actions">
      {editor ? (
        <Link className="mm-btn mm-btn--light" href="/admin/studio">
          Generate content
        </Link>
      ) : null}
      <Link className="mm-btn mm-btn--glass" href="/admin/collections/articles/create">
        New article
      </Link>
    </div>
  </div>
)

/** Replaces Payload's dashboard, which lists every collection as a card. */
export const DashboardView = async ({ payload, user }: ServerProps) => {
  const name = (user as { name?: string } | null)?.name?.split(' ')[0] || 'there'
  if (!hasRole(user as never, 'admin', 'editor'))
    return (
      <div className="mm-page">
        <Hero name={name} editor={false} />
        <div className="mm-quicks">
          <Quick
            href="/admin/collections/articles"
            icon="pen"
            title="Articles"
            text="Open drafts and published work"
          />
          <Quick
            href="/admin/account"
            icon="people"
            title="Your account"
            text="Name and password"
          />
        </div>
      </div>
    )

  const opts = { overrideAccess: true } as const
  const [published, review, queued, failed, subscribers, inquiries, privacy, recent, traffic] =
    await Promise.all([
      payload.count({
        collection: 'articles',
        where: { _status: { equals: 'published' } },
        ...opts,
      }),
      payload.countVersions({
        collection: 'articles',
        where: {
          and: [{ latest: { equals: true } }, { 'version.workflowStatus': { in: WAITING } }],
        },
        ...opts,
      }),
      payload.count({
        collection: 'content-queue',
        where: { status: { equals: 'queued' } },
        ...opts,
      }),
      payload.count({
        collection: 'content-queue',
        where: { status: { equals: 'failed' } },
        ...opts,
      }),
      payload.count({
        collection: 'subscribers',
        where: { status: { equals: 'confirmed' } },
        ...opts,
      }),
      payload.count({
        collection: 'inquiries',
        where: { and: [{ status: { equals: 'new' } }, { kind: { not_in: [...PRIVACY_KINDS] } }] },
        ...opts,
      }),
      payload.count({
        collection: 'inquiries',
        where: {
          and: [{ kind: { in: [...PRIVACY_KINDS] } }, { status: { in: ['new', 'in-progress'] } }],
        },
        ...opts,
      }),
      payload.find({
        collection: 'articles',
        sort: '-updatedAt',
        limit: 6,
        depth: 0,
        draft: true,
        ...opts,
      }),
      loadTraffic(payload, 14),
    ])

  const todo = [
    { n: review.totalDocs, text: 'Waiting for approval', href: '/admin/approvals' },
    { n: failed.totalDocs, text: 'Failed to generate', href: '/admin/studio' },
    { n: privacy.totalDocs, text: 'Open privacy requests', href: '/admin/privacy' },
    { n: inquiries.totalDocs, text: 'New reader messages', href: '/admin/collections/inquiries' },
  ].filter((t) => t.n > 0)

  return (
    <div className="mm-page">
      <Hero name={name} editor />
      <div className="mm-stats">
        <Stat
          label="Published"
          value={published.totalDocs}
          href="/admin/collections/articles"
          icon="pen"
        />
        <Stat
          label="Awaiting review"
          value={review.totalDocs}
          href="/admin/approvals"
          icon="check"
        />
        <Stat label="Queued topics" value={queued.totalDocs} href="/admin/studio" icon="spark" />
        <Stat
          label="Views, 14 days"
          value={traffic.views.toLocaleString('en-US')}
          href="/admin/analytics"
          icon="chart"
        />
        <Stat
          label="Subscribers"
          value={subscribers.totalDocs}
          href="/admin/collections/subscribers"
          icon="people"
        />
      </div>
      <div className="mm-grid mm-grid--main">
        <DailyChart title="Page views, last 14 days" days={traffic.daily} />
        <section className="mm-card">
          <h2>Needs attention</h2>
          {todo.length ? (
            <ul className="mm-todo">
              {todo.map((t) => (
                <li key={t.text}>
                  <Link href={t.href}>
                    <strong>{t.n}</strong>
                    <span>{t.text}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mm-note mm-note--ok">All clear. Nothing is waiting for you.</p>
          )}
        </section>
      </div>
      <div className="mm-grid mm-grid--main">
        <section className="mm-card">
          <h2>Recent articles</h2>
          <ul className="mm-list">
            {recent.docs.map((a) => (
              <li key={a.id}>
                <Link href={`/admin/collections/articles/${a.id}`}>{a.title}</Link>
                <span className="mm-badge" data-status={a.workflowStatus}>
                  {WORKFLOW_STATUSES[a.workflowStatus]}
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section className="mm-card">
          <h2>Shortcuts</h2>
          <div className="mm-quicks">
            <Quick
              href="/admin/studio"
              icon="spark"
              title="Generate content"
              text="Draft with AI, then review"
            />
            <Quick
              href="/admin/collections/media"
              icon="image"
              title="Media library"
              text="Photos and credits"
            />
            <Quick
              href="/admin/privacy"
              icon="shield"
              title="Privacy and consent"
              text="Cookie choices and requests"
            />
            <Quick
              href="/admin/globals/site-settings"
              icon="gear"
              title="Site settings"
              text="Publisher, newsletters, ads"
            />
          </div>
        </section>
      </div>
    </div>
  )
}
