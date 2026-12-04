import type { AdminViewServerProps } from 'payload'
import React from 'react'

import { FORMATS, WORKFLOW_STATUSES } from '@/lib/constants'

import { ApprovalRow } from './ApprovalRow'
import { AdminPage, requireEditor } from './ui'

const WAITING = ['editorial-review', 'fact-check', 'legal-review', 'approved']

const idOf = (v: unknown) => String(v && typeof v === 'object' && 'id' in v ? v.id : v)

export const ApprovalsView = async (props: AdminViewServerProps) => {
  const allowed = requireEditor(props, '/admin/approvals')
  const { payload, user } = props.initPageResult.req
  const versions = allowed
    ? await payload.findVersions({
        collection: 'articles',
        where: {
          and: [{ latest: { equals: true } }, { 'version.workflowStatus': { in: WAITING } }],
        },
        sort: '-updatedAt',
        limit: 50,
        depth: 1,
        overrideAccess: true,
      })
    : null
  const byline = user?.authorProfile
  const editor = byline && typeof byline === 'object' ? byline.id : (byline ?? null)
  return (
    <AdminPage
      props={props}
      allowed={allowed}
      title="Approvals"
      intro="Read the draft and check the facts listed in its internal notes before publishing."
    >
      {versions?.docs.length ? (
        <section className="mm-card">
          <table className="mm-table">
            <thead>
              <tr>
                <th>Article</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {versions.docs.map(({ parent, version }) => (
                <ApprovalRow
                  key={idOf(parent)}
                  id={idOf(parent)}
                  title={version.title}
                  format={FORMATS[version.format].label}
                  status={version.workflowStatus}
                  statusLabel={WORKFLOW_STATUSES[version.workflowStatus]}
                  ai={!!version.aiAssistance?.used}
                  notes={version.internalNotes ?? ''}
                  cover={
                    version.featuredImage && typeof version.featuredImage === 'object'
                      ? (version.featuredImage.sizes?.thumb?.url ??
                        version.featuredImage.url ??
                        null)
                      : null
                  }
                  editor={version.editor || version.reviewer ? null : editor}
                />
              ))}
            </tbody>
          </table>
        </section>
      ) : versions ? (
        <p className="mm-note mm-note--ok">Nothing is waiting for review.</p>
      ) : null}
    </AdminPage>
  )
}
