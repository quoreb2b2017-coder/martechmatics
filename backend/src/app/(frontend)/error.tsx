'use client'

import Link from 'next/link'
import { useEffect } from 'react'

/**
 * A page failed to render, usually because the content API did not answer in
 * time. The header and footer stay in place, so readers can retry or move on.
 */
export default function PageError({
  error,
  retry,
}: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="container not-found" role="alert">
      <p className="error-kicker">Something went wrong</p>
      <h1>This page did not load</h1>
      <p>
        It is usually a short interruption on our side. Try again, or pick up from another section.
      </p>
      <div className="error-actions">
        <button type="button" className="btn" onClick={() => retry()}>
          Try again
        </button>
        <Link className="btn btn--quiet" href="/">
          Go to the homepage
        </Link>
      </div>
      {error.digest ? <p className="error-ref">Reference: {error.digest}</p> : null}
    </div>
  )
}
