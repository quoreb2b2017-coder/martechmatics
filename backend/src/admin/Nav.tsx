import type { ServerProps, VisibleEntities } from 'payload'
import React from 'react'

import { hasRole } from '@/access'
import { ROLES } from '@/lib/constants'

import { NavClient, type NavLink } from './NavClient'

const labelOf = (label: unknown, slug: string) =>
  typeof label === 'string' ? label : slug.replace(/-/g, ' ')

type Grants = Record<string, { read?: unknown } | undefined>

/** Sidebar. Only shows what the signed-in person may read; Payload still enforces access. */
export const Nav = ({
  payload,
  user,
  permissions,
  visibleEntities,
}: ServerProps & { visibleEntities?: VisibleEntities }) => {
  const groups = new Map<string, NavLink[]>()
  const add = (group: unknown, link: NavLink) => {
    const key = typeof group === 'string' ? group : 'More'
    groups.set(key, [...(groups.get(key) ?? []), link])
  }
  for (const c of payload.config.collections) {
    if (!visibleEntities?.collections.includes(c.slug as never)) continue
    if (!(permissions?.collections as Grants | undefined)?.[c.slug]?.read) continue
    const href = `/admin/collections/${c.slug}`
    add(c.admin.group, { href, label: labelOf(c.labels.plural, c.slug) })
  }
  for (const g of payload.config.globals) {
    if (!visibleEntities?.globals.includes(g.slug as never)) continue
    if (!(permissions?.globals as Grants | undefined)?.[g.slug]?.read) continue
    add(g.admin?.group, { href: `/admin/globals/${g.slug}`, label: labelOf(g.label, g.slug) })
  }
  const person = user as { name?: string; email?: string; role?: keyof typeof ROLES } | null
  return (
    <NavClient
      editor={hasRole(user as never, 'admin', 'editor')}
      groups={[...groups].map(([name, links]) => ({ name, links }))}
      name={person?.name || person?.email || ''}
      role={person?.role ? String(ROLES[person.role]) : ''}
      siteUrl={process.env.FRONTEND_URL || process.env.NEXT_PUBLIC_SITE_URL || '/'}
    />
  )
}
