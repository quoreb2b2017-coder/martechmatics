import type { MetadataRoute } from 'next'

import { SECTION_KEYS } from '@/lib/constants'
import { getCategories, getCategoryCounts } from '@/lib/queries'
import { absoluteUrl } from '@/lib/urls'

export const revalidate = 3600

type Row = { path?: string | null; updatedAt?: string; seo?: { noIndex?: boolean | null } | null }

const api = () => (process.env.PAYLOAD_API_URL || 'http://localhost:3000').replace(/\/$/, '')

/** Published documents only: the public API never returns drafts. */
async function rows(collection: string, extra = ''): Promise<Row[]> {
  const res = await fetch(
    `${api()}/api/${collection}?limit=5000&depth=0&pagination=false&select[path]=true&select[updatedAt]=true&select[seo]=true${extra}`,
    { next: { revalidate: 3600 } },
  )
  if (!res.ok) return []
  const { docs } = (await res.json()) as { docs?: Row[] }
  return (docs ?? []).filter((d) => d.path && !d.seo?.noIndex)
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, counts, ...lists] = await Promise.all([
    getCategories(),
    getCategoryCounts(),
    rows('articles', '&where[workflowStatus][not_equals]=archived'),
    rows('glossary-terms'),
    rows('vendors'),
    rows('products'),
    rows('comparisons'),
    rows('pages'),
    rows('authors'),
  ])
  const statics = [
    '/',
    '/resources',
    '/software',
    '/glossary',
    '/topics',
    '/authors',
    '/newsletter',
    '/privacy-choices',
    ...SECTION_KEYS.map((s) => `/${s}`),
  ]
  const hubs = categories.filter((c) => (counts.get(c.id) ?? 0) > 0 && c.path)
  return [
    ...statics.map((p) => ({ url: absoluteUrl(p), changeFrequency: 'daily' as const })),
    ...hubs.map((c) => ({ url: absoluteUrl(c.path!), lastModified: c.updatedAt })),
    ...lists.flat().map((d) => ({ url: absoluteUrl(d.path!), lastModified: d.updatedAt })),
  ]
}
