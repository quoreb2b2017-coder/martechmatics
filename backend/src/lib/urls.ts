import { SITE, isSectionKey, type SectionKey } from './constants'

/**
 * URL rules. Every public document stores its computed `path` so links,
 * search results, sitemaps and feeds all agree.
 *
 *   Articles        /{section}/{slug}            e.g. /demand-generation/mql-sql-framework
 *   Topic hubs      /topics/{category}
 *   Tags            /tags/{tag}
 *   Glossary        /glossary/{term}
 *   Software cat.   /software/{category}
 *   Vendors         /software/vendors/{slug}
 *   Products        /software/products/{slug}
 *   Comparisons     /software/compare/{slug}
 *   Authors         /authors/{slug}
 *   Pages           /{slug}
 *   Newsletter      /newsletter/{slug}
 */

export function articlePath(section: string | null | undefined, slug: string): string {
  const safeSection: SectionKey = section && isSectionKey(section) ? section : 'news'
  return `/${safeSection}/${slug}`
}

export const paths = {
  section: (key: SectionKey) => `/${key}`,
  topic: (slug: string) => `/topics/${slug}`,
  tag: (slug: string) => `/tags/${slug}`,
  glossary: (slug: string) => `/glossary/${slug}`,
  softwareCategory: (slug: string) => `/software/${slug}`,
  vendor: (slug: string) => `/software/vendors/${slug}`,
  product: (slug: string) => `/software/products/${slug}`,
  comparison: (slug: string) => `/software/compare/${slug}`,
  author: (slug: string) => `/authors/${slug}`,
  page: (slug: string) => `/${slug}`,
  newsletterIssue: (slug: string) => `/newsletter/${slug}`,
}

const COLLECTION_PATHS: Record<string, (slug: string) => string> = {
  categories: paths.topic,
  tags: paths.tag,
  'glossary-terms': paths.glossary,
  'software-categories': paths.softwareCategory,
  vendors: paths.vendor,
  products: paths.product,
  comparisons: paths.comparison,
  authors: paths.author,
  pages: paths.page,
  'newsletter-issues': paths.newsletterIssue,
}

/** Resolves the public path for a populated document from any collection. */
export function pathForDoc(
  collection: string,
  doc: { slug?: string | null; path?: string | null } | null | undefined,
): string {
  if (!doc) return '/'
  if (doc.path) return doc.path
  if (!doc.slug) return '/'
  const builder = COLLECTION_PATHS[collection]
  return builder ? builder(doc.slug) : `/${doc.slug}`
}

/**
 * Where readers go. In production the public site has its own host
 * (FRONTEND_URL), so links sent by email must not point at the API host.
 */
export function publicSiteUrl(): string {
  return (process.env.FRONTEND_URL || SITE.url).replace(/\/$/, '')
}

export function absoluteUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path
  return `${SITE.url}${path.startsWith('/') ? path : `/${path}`}`
}

/** Only allow http(s) URLs through to rendered hrefs. */
export function safeExternalUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
      ? parsed.toString()
      : undefined
  } catch {
    return undefined
  }
}

export function hostnameOf(url: string | null | undefined): string {
  try {
    return url ? new URL(url).hostname.replace(/^www\./, '') : ''
  } catch {
    return ''
  }
}
