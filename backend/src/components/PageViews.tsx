'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'

import { useConsent } from './Consent'

function idIn(storage: Storage, key: string): string {
  let id = storage.getItem(key)
  if (!id) {
    id = crypto.randomUUID()
    storage.setItem(key, id)
  }
  return id
}

/** Sends one page view per navigation, only after analytics consent. */
export function PageViews() {
  const pathname = usePathname()
  // null means no choice yet, or not read yet during hydration.
  const allowed = useConsent()?.analytics ?? null
  const last = useRef('')

  useEffect(() => {
    try {
      if (allowed === null) return
      if (!allowed) {
        localStorage.removeItem('mm_vid')
        sessionStorage.removeItem('mm_sid')
        return
      }
      if (last.current === pathname) return
      const first = last.current === ''
      last.current = pathname
      const params = new URLSearchParams(location.search)
      let referrerHost = ''
      if (first && document.referrer) {
        const host = new URL(document.referrer).hostname
        if (host !== location.hostname) referrerHost = host
      }
      void fetch('/api/public/event', {
        method: 'POST',
        keepalive: true,
        credentials: 'omit',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consent: true,
          visitor: idIn(localStorage, 'mm_vid'),
          session: idIn(sessionStorage, 'mm_sid'),
          path: pathname,
          referrerHost,
          utmSource: params.get('utm_source') ?? '',
          utmMedium: params.get('utm_medium') ?? '',
          utmCampaign: params.get('utm_campaign') ?? '',
        }),
      }).catch(() => undefined)
    } catch {
      // Storage blocked: skip analytics.
    }
  }, [pathname, allowed])

  return null
}
