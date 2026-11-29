'use client'

import Link from 'next/link'
import Script from 'next/script'
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'

/**
 * Cookie consent. Two categories beyond strictly necessary cookies:
 * analytics and advertising. Both are off until the reader says yes, and
 * "Reject" is as easy as "Accept". The choice is stored for 180 days.
 *
 * The consent cookie is treated as an external store, read with
 * useSyncExternalStore, so every component sees the same choice.
 */

type Choice = { analytics: boolean; ads: boolean; v: number }
const COOKIE = 'mm_consent'
const VERSION = 1
const CHANGE_EVENT = 'mm:consent'
const OPEN_EVENT = 'mm:open-consent'
const SERVER = '__server__'

function rawCookie(): string {
  return (
    document.cookie
      .split('; ')
      .find((c) => c.startsWith(`${COOKIE}=`))
      ?.slice(COOKIE.length + 1) ?? ''
  )
}

function parseChoice(raw: string): Choice | null {
  if (!raw || raw === SERVER) return null
  try {
    const parsed = JSON.parse(decodeURIComponent(raw)) as Choice
    return parsed.v === VERSION ? parsed : null
  } catch {
    return null
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange)
  return () => window.removeEventListener(CHANGE_EVENT, onChange)
}

function writeChoice(choice: Choice) {
  const secure = location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${COOKIE}=${encodeURIComponent(JSON.stringify(choice))}; Max-Age=${60 * 60 * 24 * 180}; Path=/; SameSite=Lax${secure}`
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

/** Raw cookie value; SERVER during server rendering and hydration. */
function useConsentRaw(): string {
  return useSyncExternalStore(subscribe, rawCookie, () => SERVER)
}

export function useConsent(): Choice | null {
  const raw = useConsentRaw()
  return useMemo(() => parseChoice(raw), [raw])
}

export function ConsentBanner({ adsEnabled }: { adsEnabled: boolean }) {
  const raw = useConsentRaw()
  const [reopened, setReopened] = useState(false)
  const [custom, setCustom] = useState(false)
  const [analytics, setAnalytics] = useState(false)
  const [ads, setAds] = useState(false)

  useEffect(() => {
    const reopen = () => {
      const current = parseChoice(rawCookie())
      setAnalytics(!!current?.analytics)
      setAds(!!current?.ads)
      setCustom(true)
      setReopened(true)
    }
    window.addEventListener(OPEN_EVENT, reopen)
    return () => window.removeEventListener(OPEN_EVENT, reopen)
  }, [])

  const save = useCallback((choice: Omit<Choice, 'v'>) => {
    writeChoice({ ...choice, v: VERSION })
    setReopened(false)
  }, [])

  // Hidden on the server; shown on the client when no valid choice is stored.
  const open = reopened || (raw !== SERVER && parseChoice(raw) === null)

  if (!open) return null

  return (
    <section className="consent" role="region" aria-label="Cookie choices">
      <p>
        We use cookies that are needed to run the site. With your permission we would also use
        analytics cookies to understand which coverage is useful
        {adsEnabled ? ', and advertising cookies to show and measure ads' : ''}. See our{' '}
        <Link href="/cookie-policy">cookie policy</Link>.
      </p>
      {custom ? (
        <div style={{ display: 'grid', gap: '0.5rem' }}>
          <label className="check">
            <input
              type="checkbox"
              checked={analytics}
              onChange={(e) => setAnalytics(e.target.checked)}
            />
            <span>Analytics</span>
          </label>
          {adsEnabled ? (
            <label className="check">
              <input type="checkbox" checked={ads} onChange={(e) => setAds(e.target.checked)} />
              <span>Advertising</span>
            </label>
          ) : null}
        </div>
      ) : null}
      <div className="consent__actions">
        {custom ? (
          <button type="button" className="btn btn--small" onClick={() => save({ analytics, ads })}>
            Save choices
          </button>
        ) : (
          <>
            <button
              type="button"
              className="btn btn--small"
              onClick={() => save({ analytics: true, ads: adsEnabled })}
            >
              Accept all
            </button>
            <button
              type="button"
              className="btn btn--small"
              onClick={() => save({ analytics: false, ads: false })}
            >
              Reject non-essential
            </button>
            <button
              type="button"
              className="btn btn--small btn--quiet"
              onClick={() => setCustom(true)}
            >
              Choose
            </button>
          </>
        )}
      </div>
    </section>
  )
}

export function CookieSettingsButton() {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}>
      Cookie settings
    </button>
  )
}

/**
 * Loads analytics only after consent. Plausible is cookieless but still waits
 * for consent here, which keeps behavior identical across providers.
 */
export function Analytics({
  provider,
  siteId,
}: {
  provider?: string | null
  siteId?: string | null
}) {
  const consent = useConsent()
  if (!provider || provider === 'none' || !siteId || !consent?.analytics) return null
  if (provider === 'plausible') {
    return (
      <Script
        src="https://plausible.io/js/script.js"
        data-domain={siteId}
        strategy="afterInteractive"
      />
    )
  }
  if (provider === 'ga4') {
    return (
      <>
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(siteId)}`}
          strategy="afterInteractive"
        />
        <Script id="ga4-init" strategy="afterInteractive">
          {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(siteId)},{anonymize_ip:true});`}
        </Script>
      </>
    )
  }
  return null
}

/** Ad slot. Renders a labeled, fixed-size space; the ad loads only with consent. */
export function AdFrame({
  slot,
  size,
  script,
}: {
  slot: string
  size: 'leaderboard' | 'rectangle'
  script?: string | null
}) {
  const consent = useConsent()
  return (
    <div className="ad-slot" data-size={size}>
      <span className="ad-slot__label">Advertisement</span>
      <div
        className="ad-slot__frame"
        data-ad-slot={slot}
        data-ad-consent={consent?.ads ? 'granted' : 'denied'}
      />
      {consent?.ads && script ? <Script src={script} strategy="lazyOnload" /> : null}
    </div>
  )
}
