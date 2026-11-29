'use client'

import { useEffect } from 'react'

import { SearchIcon } from './Icons'

type Props = {
  id: string
  defaultValue?: string
  placeholder?: string
  autoFocus?: boolean
  /** Compact bar for the masthead, with a slash shortcut. */
  compact?: boolean
  /** Larger bar for the search page. */
  hero?: boolean
}

export function SearchBar({
  id,
  defaultValue = '',
  placeholder = 'Search articles, guides and terms',
  autoFocus,
  compact,
  hero,
}: Props) {
  useEffect(() => {
    if (!compact) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target
      if (!(target instanceof HTMLElement)) return
      const typing =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable
      if (typing) return
      const field = document.getElementById(id)
      if (!(field instanceof HTMLInputElement) || field.getClientRects().length === 0) return
      event.preventDefault()
      field.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [compact, id])

  const className = ['search-bar', compact ? 'search-bar--compact' : '', hero ? 'search-bar--hero' : '']
    .filter(Boolean)
    .join(' ')

  return (
    <form action="/search" method="get" role="search" className={className}>
      <label htmlFor={id} className="visually-hidden">
        Search MartechMatics
      </label>
      <span className="search-bar__icon">
        <SearchIcon />
      </span>
      <input
        id={id}
        className="search-bar__input"
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder={placeholder}
        autoFocus={autoFocus}
        autoComplete="off"
        enterKeyHint="search"
        maxLength={120}
      />
      {compact ? (
        <kbd className="search-bar__hint" aria-hidden>
          /
        </kbd>
      ) : null}
      <button className="search-bar__submit" type="submit">
        Search
      </button>
    </form>
  )
}
