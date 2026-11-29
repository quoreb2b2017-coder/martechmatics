import Link from 'next/link'

import { PRIMARY_NAV } from '@/lib/navigation'
import { getCategories, getCategoryCounts } from '@/lib/queries'

import { StackGlyph } from './Icons'
import { MobileMenu, type MenuGroup } from './MobileMenu'
import { NavLink } from './NavLink'
import { NavSearch } from './NavSearch'

export function Wordmark({ tagline }: { tagline?: string | null }) {
  return (
    <Link href="/" className="wordmark" aria-label="MartechMatics home">
      <StackGlyph className="wordmark__glyph" />
      <span className="wordmark__name">
        Martech<span>Matics</span>
      </span>
      {tagline ? <span className="wordmark__tagline">{tagline}</span> : null}
    </Link>
  )
}

export async function Header({ tagline }: { tagline?: string | null }) {
  const [categories, counts] = await Promise.all([getCategories(), getCategoryCounts()])
  const hubs = categories.filter((c) => !c.parent && (counts.get(c.id) ?? 0) > 0)

  const groups: MenuGroup[] = [
    { title: 'Sections', links: PRIMARY_NAV.map((n) => ({ href: n.href, label: n.label })) },
    ...(hubs.length
      ? [
          {
            title: 'Topics',
            links: hubs.map((c) => ({ href: c.path || `/topics/${c.slug}`, label: c.name })),
          },
        ]
      : []),
    {
      title: 'More',
      links: [
        { href: '/glossary', label: 'Glossary' },
        { href: '/newsletter', label: 'Newsletter' },
        { href: '/about', label: 'About MartechMatics' },
        { href: '/contact', label: 'Contact the newsroom' },
      ],
    },
  ]

  return (
    <header className="site-header">
      <div className="container masthead">
        <Wordmark tagline={tagline} />
        <NavSearch />
        <div className="masthead__actions">
          <Link href="/newsletter" className="btn btn--subscribe">
            <span className="btn-subscribe__short">Subscribe</span>
            <span className="btn-subscribe__full">Subscribe now</span>
            <svg className="btn-subscribe__arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
          <MobileMenu groups={groups} />
        </div>
      </div>
      <nav className="primary-nav" aria-label="Sections">
        <div className="container">
          <ul>
            {PRIMARY_NAV.map((item) => (
              <li key={item.href}>
                <NavLink href={item.href}>{item.label}</NavLink>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </header>
  )
}
