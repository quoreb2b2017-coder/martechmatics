'use client'

import { useState, useSyncExternalStore } from 'react'

const noSubscribe = () => () => undefined

/**
 * Sharing without third-party scripts: plain share URLs plus copy-link and,
 * where supported, the device share sheet.
 */
export function Share({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false)
  // False on the server and during hydration, so both render the same markup.
  const canShare = useSyncExternalStore(
    noSubscribe,
    () => 'share' in navigator,
    () => false,
  )
  const encodedUrl = encodeURIComponent(url)
  const encodedTitle = encodeURIComponent(title)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      setCopied(false)
    }
  }

  const native = async () => {
    try {
      await navigator.share({ title, url })
    } catch {
      // Reader dismissed the share sheet.
    }
  }

  return (
    <div className="share" role="group" aria-label="Share this article">
      <span className="share__label">Share</span>
      <a
        className="btn btn--quiet btn--small"
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        LinkedIn
      </a>
      <a
        className="btn btn--quiet btn--small"
        href={`https://x.com/intent/post?url=${encodedUrl}&text=${encodedTitle}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        X
      </a>
      <a
        className="btn btn--quiet btn--small"
        href={`mailto:?subject=${encodedTitle}&body=${encodedUrl}`}
      >
        Email
      </a>
      <button type="button" className="btn btn--quiet btn--small" onClick={copy} aria-live="polite">
        {copied ? 'Link copied' : 'Copy link'}
      </button>
      {canShare ? (
        <button type="button" className="btn btn--quiet btn--small" onClick={native}>
          More
        </button>
      ) : null}
    </div>
  )
}
