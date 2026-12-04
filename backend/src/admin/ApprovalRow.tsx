'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import React, { useState } from 'react'

import { call } from './call'

export function ApprovalRow(props: {
  id: string
  title: string
  format: string
  status: string
  statusLabel: string
  ai: boolean
  notes: string
  cover: string | null
  /** The signed-in editor's public byline, when the article names no checker yet. */
  editor: string | null
}) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const url = `/articles/${props.id}?depth=0`

  const act = async (action: () => Promise<unknown>) => {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
      router.refresh()
    }
  }

  const publish = () => {
    const credit = props.editor ? ' Your byline will be shown as the editor.' : ''
    if (!confirm(`Publish "${props.title}"? Confirm you have read and fact-checked it.${credit}`))
      return
    void act(async () => {
      if (props.status !== 'approved')
        await call(`${url}&draft=true`, 'PATCH', {
          workflowStatus: 'approved',
          ...(props.editor ? { editor: props.editor } : {}),
        })
      await call(url, 'PATCH', { _status: 'published' })
    })
  }

  return (
    <tr>
      <td>
        {props.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="mm-thumb" src={props.cover} alt="" />
        ) : null}
        <Link href={`/admin/collections/articles/${props.id}`}>{props.title}</Link>
        <div className="mm-muted">
          {props.format}
          {props.ai ? ' · AI-assisted' : ''}
        </div>
        {props.notes ? (
          <details>
            <summary>Internal notes</summary>
            <pre className="mm-notes">{props.notes}</pre>
          </details>
        ) : null}
        {error ? <div className="mm-error">{error}</div> : null}
      </td>
      <td>
        <span className="mm-badge">{props.statusLabel}</span>
      </td>
      <td>
        <div className="mm-actions">
          <Link className="mm-btn mm-btn--quiet" href={`/admin/collections/articles/${props.id}`}>
            Review
          </Link>
          <button
            type="button"
            className="mm-btn mm-btn--quiet"
            disabled={busy}
            onClick={() => void act(() => call('/studio/cover', 'POST', { id: props.id }))}
          >
            {busy ? 'Working' : 'New photo'}
          </button>
          <button type="button" className="mm-btn" disabled={busy} onClick={publish}>
            Approve and publish
          </button>
          {props.status === 'approved' ? null : (
            <button
              type="button"
              className="mm-btn mm-btn--quiet"
              disabled={busy}
              onClick={() =>
                void act(() => call(`${url}&draft=true`, 'PATCH', { workflowStatus: 'draft' }))
              }
            >
              Send back
            </button>
          )}
        </div>
      </td>
    </tr>
  )
}
