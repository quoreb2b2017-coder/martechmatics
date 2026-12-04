import Link from 'next/link'

import type { SiteSetting } from '@/payload-types'
import { safeExternalUrl } from '@/lib/urls'
import { getCategories, getCategoryCounts, getPages } from '@/lib/queries'

import { CookieSettingsButton } from './Consent'
import { Wordmark } from './Header'

const NETWORK_LABELS: Record<string, string> = {
  linkedin: 'LinkedIn',
  x: 'X',
  youtube: 'YouTube',
  threads: 'Threads',
  bluesky: 'Bluesky',
  mastodon: 'Mastodon',
}

export async function Footer({ settings }: { settings: SiteSetting }) {
  const [categories, counts, pages] = await Promise.all([
    getCategories(),
    getCategoryCounts(),
    getPages(),
  ])
  const hubs = categories.filter((c) => !c.parent && (counts.get(c.id) ?? 0) > 0)
  const editorial = pages.filter((p) => p.group === 'editorial')
  const company = pages.filter((p) => p.group === 'company')
  const legal = pages.filter((p) => p.group === 'legal')
  const publications = (settings.publications ?? []).filter(
    (p) => p.verified && safeExternalUrl(p.url),
  )
  const social = (settings.social ?? []).filter((s) => safeExternalUrl(s.url))
  const editions = (settings.newsletters ?? []).map((n) => ({ ...n }))
  const primaryEdition = editions.find((e) => e.defaultSelected) ?? editions[0]
  const year = new Date().getFullYear()

  return (
    <footer className="site-footer">
      <div className="container">
        {primaryEdition ? (
          <div className="footer-cta">
            <div>
              <h2>{primaryEdition.name}</h2>
              <p>
                {primaryEdition.description} {primaryEdition.frequency}.
              </p>
            </div>
            <Link className="btn" href="/newsletter">
              Subscribe to the briefing
            </Link>
          </div>
        ) : null}

        <div className="footer-cols">
          <div className="footer-brand">
            <Wordmark />
            <p>
              {settings.description ||
                'Reporting, analysis and practical guides on marketing technology for B2B marketing teams.'}
            </p>
            <a className="footer-rss" href="/feed.xml">
              RSS feed
            </a>
            {social.length ? (
              <ul className="footer-social" aria-label="MartechMatics on social media">
                {social.map((s) => (
                  <li key={s.id ?? s.url}>
                    <a href={safeExternalUrl(s.url)} rel="me noopener noreferrer" target="_blank">
                      {NETWORK_LABELS[s.network] ?? s.network}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <nav aria-labelledby="footer-topics">
            <h2 id="footer-topics">Topics</h2>
            <ul>
              <li>
                <Link href="/news">News</Link>
              </li>
              {hubs.map((c) => (
                <li key={c.id}>
                  <Link href={c.path || `/topics/${c.slug}`}>{c.name}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-labelledby="footer-resources">
            <h2 id="footer-resources">Resources</h2>
            <ul>
              <li>
                <Link href="/resources">Research and guides</Link>
              </li>
              <li>
                <Link href="/software">Software comparisons</Link>
              </li>
              <li>
                <Link href="/glossary">Glossary</Link>
              </li>
              <li>
                <Link href="/newsletter">Newsletters</Link>
              </li>
              <li>
                <Link href="/authors">Authors and editors</Link>
              </li>
            </ul>
          </nav>
          <nav aria-labelledby="footer-standards">
            <h2 id="footer-standards">Our standards</h2>
            <ul>
              {editorial.map((p) => (
                <li key={p.id}>
                  <Link href={p.path || `/${p.slug}`}>{p.title}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-labelledby="footer-company">
            <h2 id="footer-company">Company</h2>
            <ul>
              {company.map((p) => (
                <li key={p.id}>
                  <Link href={p.path || `/${p.slug}`}>{p.title}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {publications.length ? (
          <nav className="footer-family" aria-labelledby="footer-family">
            <h2 id="footer-family">Explore our publications</h2>
            <ul>
              {publications.map((p) => (
                <li key={p.id ?? p.url}>
                  <a href={safeExternalUrl(p.url)} rel="noopener">
                    {p.name}
                  </a>
                  <span>{p.focus}</span>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}

        <div className="footer-bottom">
          <p>
            © {year} {settings.publisherLegalName || 'MartechMatics'}. All rights reserved.
          </p>
          <ul className="footer-legal" aria-label="Legal">
            {legal.map((p) => (
              <li key={p.id}>
                <Link href={p.path || `/${p.slug}`}>{p.title}</Link>
              </li>
            ))}
            <li>
              <Link href="/privacy-choices">Your privacy choices</Link>
            </li>
            <li>
              <CookieSettingsButton />
            </li>
          </ul>
        </div>
      </div>
    </footer>
  )
}
