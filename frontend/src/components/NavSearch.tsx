'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'

import { CloseIcon, SearchIcon } from './Icons'
import { SearchBar } from './SearchBar'

/** Search expands inside the navbar row, on the same bar as the logo. */
export function NavSearch() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [shownFor, setShownFor] = useState(pathname)
  const rootRef = useRef<HTMLDivElement>(null)

  // Close on navigation. Adjusting state while rendering avoids an extra pass.
  if (shownFor !== pathname) {
    setShownFor(pathname)
    setOpen(false)
  }

  useEffect(() => {
    if (!open) return
    const frame = requestAnimationFrame(() => {
      document.getElementById('nav-search')?.focus()
    })
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onPointer)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onPointer)
    }
  }, [open])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
      const target = event.target
      if (!(target instanceof HTMLElement)) return
      const typing =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable
      if (typing) return
      event.preventDefault()
      setOpen(true)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className={`nav-search${open ? ' is-open' : ''}`} ref={rootRef}>
      <div className="nav-search__slot" inert={!open}>
        <SearchBar id="nav-search" placeholder="Search articles, guides and terms" />
      </div>
      <button
        type="button"
        className="icon-btn nav-search__toggle"
        aria-expanded={open}
        aria-controls="nav-search"
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <CloseIcon /> : <SearchIcon />}
        <span className="visually-hidden">{open ? 'Close search' : 'Open search'}</span>
      </button>
    </div>
  )
}
