'use client'

import { useNav, usePreferences, useWindowInfo } from '@payloadcms/ui'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import React, { useEffect } from 'react'

import { Icon } from './Brand'
import { AdminIcon, type IconName } from './icons'

export type NavLink = { href: string; label: string }
export type NavGroup = { name: string; links: NavLink[] }

const TOOLS: (NavLink & { icon: IconName })[] = [
  { href: '/admin/studio', label: 'Generate content', icon: 'spark' },
  { href: '/admin/approvals', label: 'Approvals', icon: 'check' },
  { href: '/admin/analytics', label: 'Analytics', icon: 'chart' },
  { href: '/admin/privacy', label: 'Privacy and consent', icon: 'shield' },
]

const GROUP_ICONS: Record<string, IconName> = {
  Editorial: 'pen',
  Taxonomy: 'tag',
  Content: 'image',
  Audience: 'people',
  'Software intelligence': 'box',
  Site: 'home',
  'AI studio': 'spark',
  Administration: 'gear',
}

// Payload closes the sidebar on laptop widths; open it once per page load instead.
let openedOnLaptop = false

export function NavClient({
  editor,
  groups,
  name,
  role,
  siteUrl,
}: {
  editor: boolean
  groups: NavGroup[]
  name: string
  role: string
  siteUrl: string
}) {
  const { hydrated, navOpen, navRef, setNavOpen, shouldAnimate } = useNav()
  const { getPreference } = usePreferences()
  const {
    breakpoints: { l, m },
  } = useWindowInfo()
  const pathname = usePathname()

  useEffect(() => {
    if (openedOnLaptop || !l || m) return
    openedOnLaptop = true
    void getPreference<{ open?: boolean }>('nav').then((p) => setNavOpen(p?.open ?? true))
  }, [l, m, getPreference, setNavOpen])

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`)
  const item = (link: NavLink, icon?: IconName, active = isActive(link.href)) => (
    <Link
      key={link.href}
      href={link.href}
      prefetch={false}
      className="mm-side__link"
      aria-current={active ? 'page' : undefined}
    >
      {icon ? <AdminIcon name={icon} /> : null}
      <span>{link.label}</span>
    </Link>
  )

  return (
    <aside
      className={[
        'nav mm-side',
        navOpen && 'nav--nav-open',
        shouldAnimate && 'nav--nav-animate',
        hydrated && 'nav--nav-hydrated',
      ]
        .filter(Boolean)
        .join(' ')}
      inert={!navOpen}
    >
      <div className="mm-side__brand">
        <Link href="/admin">
          <Icon />
          <span>MartechMatics</span>
        </Link>
        <button
          type="button"
          className="mm-side__close"
          aria-label="Close menu"
          onClick={() => setNavOpen(false)}
        >
          ×
        </button>
      </div>
      <div className="mm-side__scroll" ref={navRef as React.Ref<HTMLDivElement>}>
        <nav className="mm-side__nav" aria-label="Admin">
          {item({ href: '/admin', label: 'Dashboard' }, 'home', pathname === '/admin')}
          {editor ? TOOLS.map((t) => item(t, t.icon)) : null}
          <p className="mm-side__heading">Manage</p>
          {groups.map((g) => {
            const active = g.links.some((link) => isActive(link.href))
            // The shared name makes these an accordion: opening one closes the others.
            return (
              <details key={`${g.name}-${active}`} name="mm-side" open={active}>
                <summary className="mm-side__link">
                  <AdminIcon name={GROUP_ICONS[g.name] ?? 'box'} />
                  <span>{g.name}</span>
                </summary>
                <div className="mm-side__sub">{g.links.map((link) => item(link))}</div>
              </details>
            )
          })}
        </nav>
      </div>
      <div className="mm-side__foot">
        <a className="mm-side__link" href={siteUrl} target="_blank" rel="noopener noreferrer">
          <AdminIcon name="site" />
          <span>View website</span>
        </a>
        <div className="mm-side__user">
          <span className="mm-avatar" aria-hidden="true">
            {name.slice(0, 1).toUpperCase()}
          </span>
          <Link href="/admin/account" prefetch={false}>
            <strong>{name}</strong>
            <small>{role}</small>
          </Link>
        </div>
        <Link className="mm-side__logout" href="/admin/logout" prefetch={false}>
          <AdminIcon name="logout" />
          <span>Log out</span>
        </Link>
      </div>
    </aside>
  )
}
