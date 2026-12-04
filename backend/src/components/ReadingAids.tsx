'use client'

import { useEffect } from 'react'

/** Marks the section being read in the table of contents. */
export function ReadingAids({ ids }: { ids: string[] }) {
  const key = ids.join('|')
  useEffect(() => {
    const heads = key
      .split('|')
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => !!el)
    const update = () => {
      let current = heads[0]
      for (const el of heads) if (el.getBoundingClientRect().top < 160) current = el
      document.querySelectorAll('.toc a').forEach((a) => {
        if (a.getAttribute('href') === `#${current?.id}`) a.setAttribute('aria-current', 'true')
        else a.removeAttribute('aria-current')
      })
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [key])
  return null
}
