import type { Field } from 'payload'
import type { BeforeSync } from '@payloadcms/plugin-search/types'

import { FORMATS, type FormatKey } from './constants'
import { truncate } from './text'

/**
 * Extra fields stored on each search index record so the results page can
 * render a useful snippet and link without a second query.
 */
export const searchFields: Field[] = [
  { name: 'path', type: 'text', index: true, admin: { readOnly: true } },
  { name: 'excerpt', type: 'textarea', admin: { readOnly: true } },
  { name: 'kind', label: 'Result type', type: 'text', admin: { readOnly: true } },
  {
    name: 'keywords',
    type: 'textarea',
    admin: { readOnly: true, description: 'Extra terms the search matches on.' },
  },
  { name: 'date', type: 'date', admin: { readOnly: true } },
]

const KIND: Record<string, string> = {
  'glossary-terms': 'Glossary',
  vendors: 'Vendor profile',
  products: 'Product profile',
  comparisons: 'Comparison',
}

export const searchBeforeSync: BeforeSync = ({ originalDoc, searchDoc, collectionSlug }) => {
  const doc = originalDoc as Record<string, unknown>
  const title = String(doc.title ?? doc.term ?? doc.name ?? searchDoc.title ?? '')
  const excerpt = String(doc.standfirst ?? doc.shortDefinition ?? doc.summary ?? '')
  const kind =
    collectionSlug === 'articles'
      ? (FORMATS[(doc.format as FormatKey) ?? 'news']?.label ?? 'Article')
      : (KIND[collectionSlug] ?? 'Page')
  const keywords = [doc.abbreviation, doc.slug].filter(Boolean).join(' ')

  return {
    ...searchDoc,
    title,
    path: (doc.path as string) ?? '',
    excerpt: truncate(excerpt, 260),
    kind,
    keywords,
    date:
      (doc.publishedAt as string) ??
      (doc.lastReviewedAt as string) ??
      (doc.updatedAt as string) ??
      null,
  }
}
