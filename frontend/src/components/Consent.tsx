'use client'

import Link from 'next/link'
import Script from 'next/script'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'

/**
 * Cookie consent. Two categories beyond strictly necessary storage: analytics
 * and advertising. Both are off until the reader says yes, and rejecting is as
 * easy as accepting. The choice lasts 180 days. Each choice gets a random
 * receipt id so we can show what was agreed without storing who agreed.
 */

type Choice = { analytics: boolean; ads: boolean; v: number; id: string; at: string }
type Action = 'accept-all' | 'reject-all' | 'custom'
const COOKIE = 'mm_consent'
/** Raise this when the purposes or wording change, so everyone is asked again. */
const VERSION = 2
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
  // Picks up a choice made in another tab.
  window.addEventListener('focus', onChange)
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange)
    window.removeEventListener('focus', onChange)
  }
}

/** Global Privacy Control: a browser-level request not to sell or share data. */
const gpcOn = () =>
  (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true

const noSubscribe = () => () => undefined
const useGpc = () => useSyncExternalStore(noSubscribe, gpcOn, () => false)

/** Erases analytics identifiers from this browser and returns the visitor id to erase on the server. */
function clearAnalytics(): string {
  let visitor = ''
  try {
    visitor = localStorage.getItem('mm_vid') ?? ''
    localStorage.removeItem('mm_vid')
    sessionStorage.removeItem('mm_sid')
  } catch {
    // Storage blocked: nothing was stored.
  }
  const host = location.hostname
  const domains = ['', host, `.${host}`, `.${host.split('.').slice(-2).join('.')}`]
  for (const part of document.cookie.split('; ')) {
    const name = part.split('=')[0]
    if (!/^_g(a|id|at)/.test(name)) continue
    for (const d of domains)
      document.cookie = `${name}=; Max-Age=0; Path=/${d ? `; Domain=${d}` : ''}`
  }
  return visitor
}

function saveChoice(analytics: boolean, ads: boolean, action: Action) {
  const before = parseChoice(rawCookie())
  const gpc = gpcOn()
  const choice: Choice = {
    analytics,
    ads: ads && !gpc,
    v: VERSION,
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
  }
  const forget = analytics ? '' : clearAnalytics()
  const secure = location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${COOKIE}=${encodeURIComponent(JSON.stringify(choice))}; Max-Age=${60 * 60 * 24 * 180}; Path=/; SameSite=Lax${secure}`
  window.dispatchEvent(new Event(CHANGE_EVENT))

  const withdrawn = (!!before?.analytics && !choice.analytics) || (!!before?.ads && !choice.ads)
  const sent = fetch('/api/public/event', {
    method: 'POST',
    keepalive: true,
    credentials: 'omit',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      kind: 'consent',
      receipt: choice.id,
      version: VERSION,
      analytics: choice.analytics,
      ads: choice.ads,
      gpc,
      action: withdrawn ? 'withdraw' : action,
      path: location.pathname,
      forget,
    }),
  }).catch(() => undefined)
  // Third-party scripts already running can only be stopped by reloading.
  if (withdrawn) void sent.finally(() => location.reload())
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
  const choice = useMemo(() => parseChoice(raw), [raw])
  const gpc = useGpc()
  const dialog = useRef<HTMLDialogElement>(null)
  const [analytics, setAnalytics] = useState(false)
  const [ads, setAds] = useState(false)

  useEffect(() => {
    const open = () => {
      const current = parseChoice(rawCookie())
      setAnalytics(!!current?.analytics)
      setAds(!!current?.ads && !gpcOn())
      if (!dialog.current?.open) dialog.current?.showModal()
    }
    window.addEventListener(OPEN_EVENT, open)
    return () => window.removeEventListener(OPEN_EVENT, open)
  }, [])

  const close = () => dialog.current?.close()
  const save = (a: boolean, b: boolean, action: Action) => {
    saveChoice(a, b, action)
    close()
  }
  const acceptAll = () => save(true, adsEnabled, 'accept-all')
  const rejectAll = () => save(false, false, 'reject-all')

  // Hidden on the server; shown on the client when no valid choice is stored.
  const ask = raw !== SERVER && choice === null

  return (
    <>
      {ask ? (
        <section className="consent" aria-labelledby="consent-title">
          <div>
            <h2 id="consent-title">Your privacy, your choice</h2>
            <p>
              We use storage that is needed to run this site. With your permission we also measure
              which coverage is read{adsEnabled ? ', and show and measure advertising' : ''}.
              Nothing optional runs until you choose. Read the{' '}
              <Link href="/cookie-policy">cookie policy</Link> and{' '}
              <Link href="/privacy-policy">privacy policy</Link>.
            </p>
            {gpc ? (
              <p className="consent__gpc">
                Your browser sends a Global Privacy Control signal. We honor it: advertising stays
                off.
              </p>
            ) : null}
          </div>
          <div className="consent__actions">
            <button type="button" className="btn btn--small" onClick={rejectAll}>
              Reject all
            </button>
            <button type="button" className="btn btn--small" onClick={acceptAll}>
              Accept all
            </button>
            <button
              type="button"
              className="btn btn--small btn--quiet"
              onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}
            >
              Manage choices
            </button>
          </div>
        </section>
      ) : null}

      <dialog
        ref={dialog}
        className="consent-dialog"
        aria-labelledby="consent-dialog-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) close()
        }}
      >
        <div className="consent-dialog__body">
          <header>
            <h2 id="consent-dialog-title">Cookie settings</h2>
            <button
              type="button"
              className="consent-dialog__close"
              aria-label="Close without saving"
              onClick={close}
            >
              ×
            </button>
          </header>
          <p>
            Choose what we may store on your device. You can change this at any time from the footer
            of every page.
          </p>
          {gpc ? (
            <p className="consent__gpc">
              Global Privacy Control is on in your browser, so advertising stays off.
            </p>
          ) : null}
          <ul className="consent-list">
            <li>
              <div>
                <h3>Strictly necessary</h3>
                <p>Remembers this choice. It cannot be switched off.</p>
              </div>
              <span className="consent-always">Always on</span>
            </li>
            <li>
              <label htmlFor="consent-analytics">
                <strong>Analytics</strong>
                <span>
                  Counts page views with a random id, so editors can see what is useful. We do not
                  store your name, email or IP address with it.
                </span>
              </label>
              <input
                id="consent-analytics"
                type="checkbox"
                role="switch"
                className="switch"
                checked={analytics}
                onChange={(e) => setAnalytics(e.target.checked)}
              />
            </li>
            {adsEnabled ? (
              <li>
                <label htmlFor="consent-ads">
                  <strong>Advertising</strong>
                  <span>
                    Lets advertising partners show ads and measure whether they were seen.
                  </span>
                </label>
                <input
                  id="consent-ads"
                  type="checkbox"
                  role="switch"
                  className="switch"
                  checked={ads}
                  disabled={gpc}
                  onChange={(e) => setAds(e.target.checked)}
                />
              </li>
            ) : null}
          </ul>
          {choice ? (
            <p className="consent__receipt">
              Saved {new Date(choice.at).toLocaleDateString()}. Consent reference: {choice.id}
            </p>
          ) : null}
          <div className="consent__actions">
            <button type="button" className="btn btn--small" onClick={rejectAll}>
              Reject all
            </button>
            <button type="button" className="btn btn--small" onClick={acceptAll}>
              Accept all
            </button>
            <button
              type="button"
              className="btn btn--small btn--quiet"
              onClick={() => save(analytics, ads, 'custom')}
            >
              Save choices
            </button>
          </div>
          <p className="consent__links">
            <Link href="/privacy-choices" onClick={close}>
              Your privacy choices
            </Link>
            <Link href="/cookie-policy" onClick={close}>
              Cookie policy
            </Link>
            <Link href="/privacy-policy" onClick={close}>
              Privacy policy
            </Link>
          </p>
        </div>
      </dialog>
    </>
  )
}

/** Opens the cookie settings dialog. */
export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}
    >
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
