import '@fontsource-variable/schibsted-grotesk'
import '@fontsource-variable/literata/opsz.css'
import './globals.css'

import type { Metadata, Viewport } from 'next'
import { draftMode } from 'next/headers'
import Link from 'next/link'
import { Suspense, type ReactNode } from 'react'

import { JsonLd } from '@/components/Common'
import { Analytics, ConsentBanner } from '@/components/Consent'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { PageViews } from '@/components/PageViews'
import { RouteProgress } from '@/components/RouteProgress'
import { SITE } from '@/lib/constants'
import { organizationJsonLd, websiteJsonLd } from '@/lib/jsonld'
import { getSiteSettings } from '@/lib/queries'
import { safeExternalUrl } from '@/lib/urls'

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name}: ${SITE.tagline.replace(/\.$/, '')}`,
    template: `%s | ${SITE.name}`,
  },
  description: SITE.description,
  applicationName: SITE.name,
  alternates: {
    types: { 'application/rss+xml': [{ url: '/feed.xml', title: `${SITE.name} latest` }] },
  },
  formatDetection: { telephone: false, address: false, email: false },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0f1222' },
  ],
  width: 'device-width',
  initialScale: 1,
}

export default async function FrontendLayout({ children }: { children: ReactNode }) {
  const [settings, draft] = await Promise.all([getSiteSettings(), draftMode()])
  const sameAs = (settings.social ?? [])
    .map((s) => safeExternalUrl(s.url))
    .filter((u): u is string => !!u)

  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {draft.isEnabled ? (
          <div className="preview-bar" role="status">
            <span>Preview mode: you are seeing unpublished drafts.</span>
            <Link href="/preview/exit" prefetch={false}>
              Leave preview
            </Link>
          </div>
        ) : null}
        <Suspense fallback={null}>
          <RouteProgress />
        </Suspense>
        <Header tagline={settings.tagline} />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <Footer settings={settings} />
        <ConsentBanner adsEnabled={!!settings.adsEnabled} />
        <PageViews />
        <Analytics provider={settings.analytics?.provider} siteId={settings.analytics?.siteId} />
        <JsonLd
          data={[
            organizationJsonLd({ sameAs, legalName: settings.publisherLegalName }),
            websiteJsonLd(),
          ]}
        />
      </body>
    </html>
  )
}
