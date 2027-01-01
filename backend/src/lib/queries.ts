import type { Where } from 'payload'
import { cache } from 'react'

import type {
  Article,
  Author,
  Category,
  Comparison,
  GlossaryTerm,
  Homepage,
  NewsletterIssue,
  Page,
  Product,
  SiteSetting,
  SoftwareCategory,
  Tag,
  Vendor,
} from '@/payload-types'

import {
  FORMATS,
  PAGE_SIZE,
  formatsInFamily,
  type FormatFamily,
  type FormatKey,
  type SectionKey,
} from './constants'
import { getPayloadClient, getQueryContext } from './payload'

/**
 * All reads for public pages go through here, so access rules, depth and
 * "what counts as listable" live in one place.
 */

type Paginated<T> = {
  docs: T[]
  totalDocs: number
  totalPages: number
  page: number
  hasNextPage: boolean
}

/** Archived pieces stay reachable at their URL but leave every listing. */
const listable: Where = { workflowStatus: { not_equals: 'archived' } }

async function ctx() {
  return { payload: await getPayloadClient(), q: await getQueryContext() }
}

export const getSiteSettings = cache(async (): Promise<SiteSetting> => {
  const { payload, q } = await ctx()
  return payload.findGlobal({ slug: 'site-settings', depth: 1, ...q })
})

export const getHomepage = cache(async (): Promise<Homepage> => {
  const { payload, q } = await ctx()
  return payload.findGlobal({ slug: 'homepage', depth: 3, ...q })
})

export async function findArticles(options: {
  where?: Where
  limit?: number
  page?: number
  formats?: FormatKey[]
  families?: FormatFamily[]
  exclude?: Array<number | string>
  sort?: string
}): Promise<Paginated<Article>> {
  const { payload, q } = await ctx()
  const and: Where[] = [listable]
  if (options.where) and.push(options.where)
  const formats =
    options.formats ?? (options.families ? formatsInFamily(...options.families) : undefined)
  if (formats) and.push({ format: { in: formats } })
  if (options.exclude?.length) and.push({ id: { not_in: options.exclude } })
  const result = await payload.find({
    collection: 'articles',
    where: { and },
    limit: options.limit ?? PAGE_SIZE,
    page: options.page ?? 1,
    sort: options.sort ?? '-publishedAt',
    depth: 2,
    ...q,
  })
  return result as Paginated<Article>
}

export async function getArticleByPath(section: SectionKey, slug: string): Promise<Article | null> {
  const { payload, q } = await ctx()
  const result = await payload.find({
    collection: 'articles',
    where: { and: [{ slug: { equals: slug } }, { section: { equals: section } }] },
    limit: 1,
    depth: 3,
    ...q,
  })
  return (result.docs[0] as Article) ?? null
}

export async function getRelatedArticles(article: Article, limit = 4): Promise<Article[]> {
  const picked = (article.related ?? []).filter((r): r is Article => typeof r === 'object' && !!r)
  if (picked.length >= limit) return picked.slice(0, limit)
  const categoryId =
    typeof article.subcategory === 'object' && article.subcategory ? article.subcategory.id : null
  const pillarId =
    typeof article.primaryCategory === 'object'
      ? article.primaryCategory.id
      : article.primaryCategory
  const fill = await findArticles({
    where: categoryId
      ? { or: [{ subcategory: { equals: categoryId } }, { primaryCategory: { equals: pillarId } }] }
      : { primaryCategory: { equals: pillarId } },
    exclude: [article.id, ...picked.map((p) => p.id)],
    limit: limit - picked.length,
  })
  const combined = [...picked, ...fill.docs]
  if (combined.length >= limit) return combined
  // Thin topic: top up with the latest pieces from across the site.
  const latest = await findArticles({
    exclude: [article.id, ...combined.map((p) => p.id)],
    limit: limit - combined.length,
  })
  return [...combined, ...latest.docs]
}

/* Taxonomy ------------------------------------------------------------ */

export const getCategories = cache(async (): Promise<Category[]> => {
  const { payload, q } = await ctx()
  const result = await payload.find({
    collection: 'categories',
    limit: 200,
    sort: 'order',
    depth: 1,
    pagination: false,
    ...q,
  })
  return result.docs as Category[]
})

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const categories = await getCategories()
  return categories.find((c) => c.slug === slug) ?? null
}

/**
 * Number of listable published articles per category id (pillar and
 * subcategory). Used to hide empty hubs from navigation, sitemaps and the
 * stack map, so we never launch empty category pages.
 */
export const getCategoryCounts = cache(async (): Promise<Map<number | string, number>> => {
  const { payload, q } = await ctx()
  const result = await payload.find({
    collection: 'articles',
    where: listable,
    limit: 5000,
    pagination: false,
    depth: 0,
    select: { primaryCategory: true, subcategory: true },
    ...q,
  })
  const counts = new Map<number | string, number>()
  const bump = (id: unknown) => {
    if (typeof id === 'number' || typeof id === 'string') counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  for (const doc of result.docs as Pick<Article, 'primaryCategory' | 'subcategory'>[]) {
    bump(doc.primaryCategory)
    bump(doc.subcategory)
  }
  return counts
})

export async function getTagBySlug(slug: string): Promise<Tag | null> {
  const { payload, q } = await ctx()
  const result = await payload.find({
    collection: 'tags',
    where: { slug: { equals: slug } },
    limit: 1,
    ...q,
  })
  return (result.docs[0] as Tag) ?? null
}

/* People --------------------------------------------------------------- */

export async function getAuthors(): Promise<Author[]> {
  const { payload, q } = await ctx()
  const result = await payload.find({
    collection: 'authors',
    limit: 200,
    sort: 'name',
    depth: 1,
    pagination: false,
    ...q,
  })
  return result.docs as Author[]
}

export async function getAuthorBySlug(slug: string): Promise<Author | null> {
  const { payload, q } = await ctx()
  const result = await payload.find({
    collection: 'authors',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 1,
    ...q,
  })
  return (result.docs[0] as Author) ?? null
}

/* Pages and glossary --------------------------------------------------- */

export async function getPageBySlug(slug: string): Promise<Page | null> {
  const { payload, q } = await ctx()
  const result = await payload.find({
    collection: 'pages',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 2,
    ...q,
  })
  return (result.docs[0] as Page) ?? null
}

export const getPages = cache(async (): Promise<Page[]> => {
  const { payload, q } = await ctx()
  const result = await payload.find({
    collection: 'pages',
    limit: 100,
    sort: 'order',
    depth: 0,
    pagination: false,
    select: { title: true, slug: true, path: true, group: true, order: true },
    ...q,
  })
  return result.docs as Page[]
})

export async function getGlossaryTerms(): Promise<GlossaryTerm[]> {
  const { payload, q } = await ctx()
  const result = await payload.find({
    collection: 'glossary-terms',
    limit: 1000,
    sort: 'term',
    depth: 1,
    pagination: false,
    ...q,
  })
  return result.docs as GlossaryTerm[]
}

export async function getGlossaryTermBySlug(slug: string): Promise<GlossaryTerm | null> {
  const { payload, q } = await ctx()
  const result = await payload.find({
    collection: 'glossary-terms',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 2,
    ...q,
  })
  return (result.docs[0] as GlossaryTerm) ?? null
}

/* Software ------------------------------------------------------------- */

export const getSoftwareCategories = cache(async (): Promise<SoftwareCategory[]> => {
  const { payload, q } = await ctx()
  const result = await payload.find({
    collection: 'software-categories',
    limit: 100,
    sort: 'order',
    depth: 1,
    pagination: false,
    ...q,
  })
  return result.docs as SoftwareCategory[]
})

export async function getProducts(where?: Where): Promise<Product[]> {
  const { payload, q } = await ctx()
  const result = await payload.find({
    collection: 'products',
    where,
    limit: 200,
    sort: 'name',
    depth: 2,
    pagination: false,
    ...q,
  })
  return result.docs as Product[]
}

export async function getVendors(where?: Where): Promise<Vendor[]> {
  const { payload, q } = await ctx()
  const result = await payload.find({
    collection: 'vendors',
    where,
    limit: 200,
    sort: 'name',
    depth: 1,
    pagination: false,
    ...q,
  })
  return result.docs as Vendor[]
}

export async function getComparisons(where?: Where, limit = 50): Promise<Comparison[]> {
  const { payload, q } = await ctx()
  const result = await payload.find({
    collection: 'comparisons',
    where,
    limit,
    sort: '-publishedAt',
    depth: 2,
    ...q,
  })
  return result.docs as Comparison[]
}

export async function findOneBySlug<T>(
  collection: 'vendors' | 'products' | 'comparisons' | 'software-categories',
  slug: string,
): Promise<T | null> {
  const { payload, q } = await ctx()
  const result = await payload.find({
    collection,
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 3,
    ...q,
  })
  return (result.docs[0] as T) ?? null
}

/* Search ---------------------------------------------------------------- */

export type SearchResult = {
  id: number | string
  title: string
  path: string
  excerpt: string
  kind: string
  date?: string | null
}

export async function search(query: string, page = 1): Promise<Paginated<SearchResult>> {
  const { payload } = await ctx()
  const terms = query.trim().slice(0, 120)
  if (!terms) return { docs: [], totalDocs: 0, totalPages: 0, page: 1, hasNextPage: false }
  // The search index only ever holds published documents, so no access override is needed.
  const result = await payload.find({
    collection: 'search',
    where: {
      or: [{ title: { like: terms } }, { excerpt: { like: terms } }, { keywords: { like: terms } }],
    },
    sort: '-priority',
    limit: PAGE_SIZE,
    page,
    depth: 0,
    overrideAccess: true,
  })
  return {
    ...result,
    page: result.page ?? 1,
    docs: result.docs.map((d) => {
      const doc = d as unknown as Record<string, unknown>
      return {
        id: doc.id as number | string,
        title: String(doc.title ?? ''),
        path: String(doc.path ?? '/'),
        excerpt: String(doc.excerpt ?? ''),
        kind: String(doc.kind ?? ''),
        date: (doc.date as string) ?? null,
      }
    }),
  }
}

export function isNewsFormat(format?: FormatKey | null): boolean {
  return !!format && FORMATS[format].family === 'news'
}

export async function getNewsletterIssues(limit = 12): Promise<NewsletterIssue[]> {
  const { payload, q } = await ctx()
  const result = await payload.find({
    collection: 'newsletter-issues',
    limit,
    sort: '-issueDate',
    depth: 0,
    ...q,
  })
  return result.docs as NewsletterIssue[]
}

export async function getNewsletterIssueBySlug(slug: string): Promise<NewsletterIssue | null> {
  const { payload, q } = await ctx()
  const result = await payload.find({
    collection: 'newsletter-issues',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 2,
    ...q,
  })
  return (result.docs[0] as NewsletterIssue) ?? null
}

export async function listGlossaryParams(): Promise<Array<{ slug: string }>> {
  const { payload } = await ctx()
  const result = await payload.find({
    collection: 'glossary-terms',
    limit: 500,
    depth: 0,
    select: { slug: true },
    overrideAccess: false,
  })
  return result.docs.filter((d) => d.slug).map((d) => ({ slug: d.slug }))
}

export async function listArticleParams(): Promise<Array<{ section: string; slug: string }>> {
  const { payload } = await ctx()
  const result = await payload.find({
    collection: 'articles',
    where: { _status: { equals: 'published' } },
    limit: 200,
    sort: '-publishedAt',
    depth: 0,
    select: { slug: true, section: true },
    overrideAccess: false,
  })
  return result.docs
    .filter((d) => d.slug && d.section)
    .map((d) => ({ section: d.section as string, slug: d.slug }))
}

export async function findArticlePathBySlug(slug: string): Promise<string | null> {
  const { payload } = await ctx()
  const result = await payload.find({
    collection: 'articles',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
    overrideAccess: false,
  })
  return result.docs[0]?.path ?? null
}

/**
 * Software categories that have a guide, comparison or product profile. Only
 * these have a public page, so only these may be linked.
 */
export const getActiveSoftwareCategoryIds = cache(async (): Promise<Set<string>> => {
  const [comparisons, products, guides] = await Promise.all([
    getComparisons(undefined, 200),
    getProducts(),
    findArticles({ where: { softwareCategories: { exists: true } }, limit: 200 }),
  ])
  const idOf = (v: unknown) => String(v && typeof v === 'object' ? (v as { id: unknown }).id : v)
  return new Set([
    ...comparisons.map((c) => idOf(c.category)),
    ...products.flatMap((p) => (p.categories ?? []).map(idOf)),
    ...guides.docs.flatMap((g) => (g.softwareCategories ?? []).map(idOf)),
  ])
})
