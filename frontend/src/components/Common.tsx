import { Photo } from './Photo'
import Link from 'next/link'
import type { ReactNode } from 'react'

import type { Media } from '@/payload-types'
import { mediaOf, mediaUrl } from '@/lib/docs'
import { breadcrumbJsonLd, serializeJsonLd } from '@/lib/jsonld'

export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  )
}

export function Breadcrumbs({ items }: { items: { name: string; path: string }[] }) {
  const all = [{ name: 'Home', path: '/' }, ...items]
  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      <ol>
        {all.map((item, i) => (
          <li key={item.path + i}>
            {i === all.length - 1 ? (
              <span aria-current="page">{item.name}</span>
            ) : (
              <Link href={item.path}>{item.name}</Link>
            )}
          </li>
        ))}
      </ol>
      <JsonLd data={breadcrumbJsonLd(all)} />
    </nav>
  )
}

export function SectionHead({
  title,
  id,
  description,
  link,
  as: Heading = 'h2',
}: {
  title: string
  id: string
  description?: ReactNode
  link?: { href: string; label: string }
  as?: 'h1' | 'h2'
}) {
  return (
    <div className="section-head">
      <Heading id={id}>{title}</Heading>
      {link ? (
        <Link className="section-head__link" href={link.href}>
          {link.label}
        </Link>
      ) : null}
      {description ? <p>{description}</p> : null}
    </div>
  )
}

/** Page header: `children` render above the title (breadcrumbs, labels), `below` after the lede (filters). */
export function PageHead({
  title,
  lede,
  children,
  below,
  image,
}: {
  title: string
  lede?: ReactNode
  image?: Media | string | null
  children?: ReactNode
  below?: ReactNode
}) {
  const photo = mediaOf(image)
  const src = mediaUrl(photo, 'hero')
  return (
    <div className={src ? 'page-head page-head--photo' : 'page-head'}>
      {src ? (
        <Photo className="page-head__img" src={src} alt="" fill priority sizes="100vw" />
      ) : null}
      <div className="container">
        {children}
        <h1>{title}</h1>
        {lede ? <p className="lede">{lede}</p> : null}
        {below}
      </div>
    </div>
  )
}

export function Pagination({
  page,
  totalPages,
  basePath,
  params = {},
}: {
  page: number
  totalPages: number
  basePath: string
  params?: Record<string, string>
}) {
  if (totalPages <= 1) return null
  const href = (p: number) => {
    const search = new URLSearchParams({ ...params, ...(p > 1 ? { page: String(p) } : {}) })
    const qs = search.toString()
    return qs ? `${basePath}?${qs}` : basePath
  }
  return (
    <nav className="pagination" aria-label="Pagination">
      {page > 1 ? (
        <Link className="btn btn--quiet btn--small" href={href(page - 1)} rel="prev">
          Newer
        </Link>
      ) : (
        <span />
      )}
      <span className="pagination__status">
        Page {page} of {totalPages}
      </span>
      {page < totalPages ? (
        <Link className="btn btn--quiet btn--small" href={href(page + 1)} rel="next">
          Older
        </Link>
      ) : (
        <span />
      )}
    </nav>
  )
}

export function EmptyState({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="empty-state">
      <h2>{title}</h2>
      {children}
    </div>
  )
}

export function pageNumber(value: string | string[] | undefined): number {
  const n = Number(Array.isArray(value) ? value[0] : value)
  return Number.isInteger(n) && n > 0 && n < 1000 ? n : 1
}
