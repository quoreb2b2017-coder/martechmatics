import type { MetadataRoute } from 'next'

import { SECTION_KEYS } from '@/lib/constants'
import { getPayloadClient } from '@/lib/payload'
import { getCategories, getCategoryCounts } from '@/lib/queries'
import { absoluteUrl } from '@/lib/urls'

export const revalidate = 3600

type Row = {
  path?: string | null
  updatedAt?: string
  seo?: { noIndex?: boolean | null } | null
  workflowStatus?: string | null
}

/**
 * Everything indexable: published documents that are not archived or set to
 * noindex, and only topic hubs that have published coverage.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const payload = await getPayloadClient()
  const fetchAll = async (
    collection:
      'articles' | 'glossary-terms' | 'vendors' | 'products' | 'comparisons' | 'pages' | 'authors',
  ) => {
    const r = await payload.find({
      collection,
      limit: 5000,
      pagination: false,
      depth: 0,
      overrideAccess: false,
      select: {
        path: true,
        updatedAt: true,
        seo: true,
        ...(collection === 'articles' ? { workflowStatus: true } : {}),
      } as never,
    })
    return (r.docs as unknown as Row[]).filter(
      (d) => d.path && !d.seo?.noIndex && d.workflowStatus !== 'archived',
    )
  }

  const [articles, glossary, vendors, products, comparisons, pages, authors, categories, counts] =
    await Promise.all([
      fetchAll('articles'),
      fetchAll('glossary-terms'),
      fetchAll('vendors'),
      fetchAll('products'),
      fetchAll('comparisons'),
      fetchAll('pages'),
      fetchAll('authors'),
      getCategories(),
      getCategoryCounts(),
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
  const hubs = categories
    .filter((c) => (counts.get(c.id) ?? 0) > 0 && c.path)
    .map((c) => ({ path: c.path!, updatedAt: c.updatedAt }))

  return [
    ...statics.map((p) => ({ url: absoluteUrl(p), changeFrequency: 'daily' as const })),
    ...hubs.map((h) => ({ url: absoluteUrl(h.path), lastModified: h.updatedAt })),
    ...[
      ...articles,
      ...glossary,
      ...vendors,
      ...products,
      ...comparisons,
      ...pages,
      ...authors,
    ].map((d) => ({
      url: absoluteUrl(d.path!),
      lastModified: d.updatedAt,
    })),
  ]
}
