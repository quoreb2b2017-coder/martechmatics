'use client'

import { useState, type ReactNode } from 'react'

/** A top-level nav item. Its panel opens on hover or focus and closes once a link is used. */
export function NavItem({ hasMenu, children }: { hasMenu: boolean; children: ReactNode }) {
  const [closed, setClosed] = useState(false)
  return (
    <li
      data-menu={hasMenu || undefined}
      data-closed={closed || undefined}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('a')) setClosed(true)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setClosed(true)
        else if (e.key === 'Tab') setClosed(false)
      }}
      onMouseLeave={() => setClosed(false)}
    >
      {children}
    </li>
  )
}
