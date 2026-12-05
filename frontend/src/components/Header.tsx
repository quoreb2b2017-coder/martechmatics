import { Photo } from './Photo'
import Link from 'next/link'

import { isSectionKey, SECTIONS } from '@/lib/constants'
import { mediaOf, mediaUrl } from '@/lib/docs'
import { PRIMARY_NAV } from '@/lib/navigation'
import { findArticles, getCategories, getCategoryCounts } from '@/lib/queries'

import { StackGlyph } from './Icons'
import { MobileMenu, type MenuGroup } from './MobileMenu'
import { NavItem } from './NavItem'
import { NavLink } from './NavLink'
import { NavSearch } from './NavSearch'

export function Wordmark() {
  return (
    <Link href="/" className="wordmark" aria-label="MartechMatics home">
      <StackGlyph className="wordmark__glyph" />
      <span className="wordmark__name">
        Martech<span>Matics</span>
      </span>
    </Link>
  )
}

export async function Header({ tagline }: { tagline?: string | null }) {
  const [categories, counts] = await Promise.all([getCategories(), getCategoryCounts()])
  const hubs = categories.filter((c) => !c.parent && (counts.get(c.id) ?? 0) > 0)

  const live = (id: string) => (counts.get(id) ?? 0) > 0
  const parentOf = (c: (typeof categories)[number]) =>
    c.parent && typeof c.parent === 'object' ? c.parent.id : c.parent
  const hrefOf = (c: (typeof categories)[number]) => c.path || `/topics/${c.slug}`

  /** Topics and the two latest stories for each section that has both. */
  const menus = new Map(
    await Promise.all(
      PRIMARY_NAV.map(async (item) => {
        const key = item.href.slice(1)
        if (!isSectionKey(key)) return [item.href, null] as const
        const topics = categories.filter((c) => c.section === key && !c.parent && live(c.id))
        if (!topics.length) return [item.href, null] as const
        const { docs } = await findArticles({ where: { section: { equals: key } }, limit: 2 })
        return [item.href, { about: SECTIONS[key].description, topics, stories: docs }] as const
      }),
    ),
  )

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
    <>
      <div className="topbar">
        <div className="container">
          <span>{tagline}</span>
          <nav aria-label="More from MartechMatics">
            <Link href="/topics">All topics</Link>
            <Link href="/glossary">Glossary</Link>
            <Link href="/about">About</Link>
            <Link href="/contact">Contact</Link>
          </nav>
        </div>
      </div>
      <header className="site-header">
        <div className="container masthead">
          <Wordmark />
          <nav className="primary-nav" aria-label="Sections">
            <ul>
              {PRIMARY_NAV.map((item) => {
                const menu = menus.get(item.href)
                return (
                  <NavItem key={item.href} hasMenu={!!menu}>
                    <NavLink href={item.href}>{item.short}</NavLink>
                    {menu ? (
                      <div className="nav-menu">
                        <div className="nav-menu__about">
                          <p className="nav-menu__title">{item.label}</p>
                          <p>{menu.about}</p>
                          <Link href={item.href} className="nav-menu__all">
                            View all stories
                          </Link>
                        </div>
                        <div className="nav-menu__topics">
                          {menu.topics.map((t) => {
                            const subs = categories.filter(
                              (c) => parentOf(c) === t.id && live(c.id),
                            )
                            return (
                              <div key={t.id}>
                                <Link href={hrefOf(t)} className="nav-menu__topic">
                                  {t.name}
                                </Link>
                                {subs.length ? (
                                  <ul>
                                    {subs.map((c) => (
                                      <li key={c.id}>
                                        <Link href={hrefOf(c)}>{c.name}</Link>
                                      </li>
                                    ))}
                                  </ul>
                                ) : null}
                              </div>
                            )
                          })}
                        </div>
                        {menu.stories.length ? (
                          <div className="nav-menu__stories">
                            <p className="nav-menu__label">Latest</p>
                            {menu.stories.map((a) => {
                              const src = mediaUrl(mediaOf(a.featuredImage), 'thumb')
                              return (
                                <Link key={a.id} href={a.path || '/'} className="nav-menu__story">
                                  {src ? <Photo src={src} alt="" width={104} height={70} /> : null}
                                  <span>{a.title}</span>
                                </Link>
                              )
                            })}
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </NavItem>
                )
              })}
            </ul>
          </nav>
          <NavSearch />
          <div className="masthead__actions">
            <Link href="/newsletter" className="btn btn--subscribe">
              Subscribe
            </Link>
            <MobileMenu groups={groups} />
          </div>
        </div>
      </header>
    </>
  )
}
