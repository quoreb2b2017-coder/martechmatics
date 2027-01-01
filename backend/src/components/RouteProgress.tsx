'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'

/**
 * Shows a thin bar as soon as a same-site route change starts, then clears it
 * when the new URL is committed. The page itself fades in from the route template.
 */
export function RouteProgress() {
  const pathname = usePathname()
  const search = useSearchParams()
  const [pending, setPending] = useState(false)
  const locationKey = `${pathname}?${search.toString()}`
  const [committed, setCommitted] = useState(locationKey)

  // The new URL is committed: clear the bar while rendering, not in an effect.
  if (committed !== locationKey) {
    setCommitted(locationKey)
    setPending(false)
  }

  useEffect(() => {
    const begin = (url: URL) => {
      if (url.origin !== window.location.origin) return
      if (url.pathname.startsWith('/admin') || url.pathname.startsWith('/api')) return
      if (url.pathname === window.location.pathname && url.search === window.location.search) return
      setPending(true)
    }

    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return
      }
      const anchor = (event.target as Element | null)?.closest('a')
      if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return
      const raw = anchor.getAttribute('href')
      if (!raw || raw.startsWith('#')) return
      let url: URL
      try {
        url = new URL(anchor.href, window.location.href)
      } catch {
        return
      }
      begin(url)
    }

    const onSubmit = (event: Event) => {
      const form = event.target
      if (!(form instanceof HTMLFormElement) || form.method.toLowerCase() !== 'get') return
      let url: URL
      try {
        url = new URL(form.action || window.location.href, window.location.href)
      } catch {
        return
      }
      if (url.origin !== window.location.origin) return
      const params = new URLSearchParams()
      new FormData(form).forEach((value, key) => {
        if (typeof value === 'string') params.append(key, value)
      })
      url.search = params.toString()
      begin(url)
    }

    document.addEventListener('click', onClick, true)
    document.addEventListener('submit', onSubmit, true)
    return () => {
      document.removeEventListener('click', onClick, true)
      document.removeEventListener('submit', onSubmit, true)
    }
  }, [])

  if (!pending) return null

  return <div className="route-progress" role="progressbar" aria-label="Loading page" />
}
