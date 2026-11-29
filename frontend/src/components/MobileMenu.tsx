'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'

import { CloseIcon, MenuIcon } from './Icons'
import { SearchBar } from './SearchBar'

export type MenuGroup = { title: string; links: { href: string; label: string }[] }

/**
 * Small-screen navigation. Groups the eight sections plus topics and
 * resources so nothing is hidden, and traps focus while open.
 */
export function MobileMenu({ groups }: { groups: MenuGroup[] }) {
  const pathname = usePathname()
  // The menu belongs to the page it was opened on, so navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn !== null && openOn === pathname
  const panelRef = useRef<HTMLDivElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)

  const close = useCallback(() => {
    setOpenOn(null)
    toggleRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!open) return
    const panel = panelRef.current
    const focusables = () =>
      Array.from(
        panel?.querySelectorAll<HTMLElement>(
          'a[href], button, input, [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      )
    focusables()[0]?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
      if (event.key !== 'Tab') return
      const items = focusables()
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [open, close])

  return (
    <>
      <button
        ref={toggleRef}
        type="button"
        className="icon-btn menu-toggle"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpenOn(pathname)}
      >
        <MenuIcon />
        <span className="visually-hidden">Open menu</span>
      </button>
      <div
        id="mobile-menu"
        className="mobile-menu"
        ref={panelRef}
        hidden={!open}
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
      >
        <div className="mobile-menu__top">
          <strong>Menu</strong>
          <button type="button" className="icon-btn" onClick={close}>
            <CloseIcon />
            <span className="visually-hidden">Close menu</span>
          </button>
        </div>
        <div className="mobile-menu__body">
          <SearchBar id="mobile-search" placeholder="Search articles, guides and terms" />
          {groups.map((group) => (
            <nav key={group.title} className="mobile-menu__group" aria-label={group.title}>
              <h2>{group.title}</h2>
              <ul>
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
    </>
  )
}
