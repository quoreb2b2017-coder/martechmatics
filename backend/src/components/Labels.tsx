import Link from 'next/link'

import type { Category } from '@/payload-types'
import { FORMATS, type FormatKey } from '@/lib/constants'
import { formatDateTime, formatDay, isoDate, shouldShowUpdated } from '@/lib/dates'
import { layerOf } from '@/lib/docs'

export function TopicLabel({
  category,
  link = true,
}: {
  category: Category | null | undefined
  link?: boolean
}) {
  if (!category) return null
  const layer = layerOf(category)
  if (link && category.path) {
    return (
      <Link className="topic-label" data-layer={layer} href={category.path}>
        {category.shortName || category.name}
      </Link>
    )
  }
  return (
    <span className="topic-label" data-layer={layer}>
      {category.shortName || category.name}
    </span>
  )
}

export function FormatTag({
  format,
  commercial,
}: {
  format?: FormatKey | null
  commercial?: string | null
}) {
  if (commercial === 'sponsored') {
    return (
      <span className="format-tag" data-commercial="true">
        Sponsored
      </span>
    )
  }
  if (commercial === 'partner') {
    return (
      <span className="format-tag" data-commercial="true">
        Partner content
      </span>
    )
  }
  if (!format) return null
  const def = FORMATS[format]
  // Plain news carries no tag: the absence of a label is the signal for reporting.
  if (format === 'news') return null
  return (
    <span className="format-tag" data-family={def.family} data-format={format}>
      {def.label}
    </span>
  )
}

export function PublishedDate({
  publishedAt,
  updatedAt,
  withTime = false,
}: {
  publishedAt?: string | null
  updatedAt?: string | null
  withTime?: boolean
}) {
  if (!publishedAt) return null
  const fmt = withTime ? formatDateTime : (v: string) => formatDay(v)
  return (
    <>
      <span>
        <time dateTime={isoDate(publishedAt)}>{fmt(publishedAt)}</time>
      </span>
      {shouldShowUpdated(publishedAt, updatedAt) && updatedAt ? (
        <span>
          Updated <time dateTime={isoDate(updatedAt)}>{fmt(updatedAt)}</time>
        </span>
      ) : null}
    </>
  )
}
