'use client'

import { useEffect } from 'react'

/**
 * Last resort when the site layout itself fails. It replaces the whole
 * document, so it carries its own minimal styles.
 */
export default function GlobalError({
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
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          background: '#f4f6fa',
          color: '#14172a',
          fontFamily: "'Helvetica Neue', Arial, sans-serif",
        }}
      >
        <title>Something went wrong | MartechMatics</title>
        <main style={{ maxWidth: '32rem', padding: '2rem', textAlign: 'center' }} role="alert">
          <p style={{ margin: 0, fontWeight: 700, fontSize: '1.25rem' }}>MartechMatics</p>
          <h1 style={{ margin: '1.5rem 0 0.75rem', fontSize: '2rem', lineHeight: 1.15 }}>
            The site did not load
          </h1>
          <p style={{ margin: 0, color: '#454b66', lineHeight: 1.6 }}>
            It is usually a short interruption. Please try again in a moment.
          </p>
          <div
            style={{
              display: 'flex',
              gap: '0.75rem',
              justifyContent: 'center',
              marginTop: '1.75rem',
            }}
          >
            <button
              type="button"
              onClick={() => retry()}
              style={{
                padding: '0.75rem 1.4rem',
                border: 0,
                borderRadius: '999px',
                background: '#2b3bd6',
                color: '#fff',
                font: 'inherit',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Try again
            </button>
            {/* A full page load is right here: the app shell itself failed. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              style={{
                padding: '0.75rem 1.4rem',
                borderRadius: '999px',
                border: '1px solid #b9bfd1',
                color: '#14172a',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              Homepage
            </a>
          </div>
          {error.digest ? (
            <p style={{ marginTop: '1.5rem', color: '#5e6483', fontSize: '0.8125rem' }}>
              Reference: {error.digest}
            </p>
          ) : null}
        </main>
      </body>
    </html>
  )
}
