import { cookies, draftMode } from 'next/headers'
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

/**
 * Public reads for the site. Same functions as the CMS app, backed by its REST API
 * so this app never starts Payload or opens the database.
 */

type Paginated<T> = {
  docs: T[]
  totalDocs: number
  totalPages: number
  page: number
  hasNextPage: boolean
}

type FindBody<T> = {
  docs?: T[]
  totalDocs?: number
  totalPages?: number
  page?: number
  hasNextPage?: boolean
}

const listable = { workflowStatus: { not_equals: 'archived' } }

function api(): string {
  return (process.env.PAYLOAD_API_URL || 'http://localhost:3000').replace(/\/$/, '')
}

async function requestInit(): Promise<RequestInit & { draft: boolean }> {
  try {
    if ((await draftMode()).isEnabled) {
      const jar = await cookies()
      return { cache: 'no-store', headers: { cookie: jar.toString() }, draft: true }
    }
  } catch {
    // Static generation has no request cookies.
  }
  return { next: { revalidate: 60 }, draft: false }
}

async function apiFind<T>(
  collection: string,
  search: Record<string, string | number | undefined>,
): Promise<Paginated<T>> {
  const { draft, ...init } = await requestInit()
  const url = new URL(`${api()}/api/${collection}`)
  if (draft) url.searchParams.set('draft', 'true')
  for (const [key, value] of Object.entries(search)) {
    if (value !== undefined && value !== '') url.searchParams.set(key, String(value))
  }
  const res = await fetch(url, init)
  if (!res.ok) throw new Error(`API ${collection} responded ${res.status}`)
  const body = (await res.json()) as FindBody<T>
  return {
    docs: body.docs ?? [],
    totalDocs: body.totalDocs ?? 0,
    totalPages: body.totalPages ?? 0,
    page: body.page ?? 1,
    hasNextPage: Boolean(body.hasNextPage),
  }
}

async function apiGlobal<T>(slug: string, depth: number): Promise<T> {
  const { draft, ...init } = await requestInit()
  const url = new URL(`${api()}/api/globals/${slug}`)
  url.searchParams.set('depth', String(depth))
  if (draft) url.searchParams.set('draft', 'true')
  const res = await fetch(url, init)
  if (!res.ok) throw new Error(`API ${slug} responded ${res.status}`)
  return res.json() as Promise<T>
}

function whereParam(where: object | undefined): string | undefined {
  return where ? JSON.stringify(where) : undefined
}

export const getSiteSettings = cache(async (): Promise<SiteSetting> => apiGlobal('site-settings', 1))

export const getHomepage = cache(async (): Promise<Homepage> => apiGlobal('homepage', 3))

export async function findArticles(options: {
  where?: object
  limit?: number
  page?: number
  formats?: FormatKey[]
  families?: FormatFamily[]
  exclude?: Array<number | string>
  sort?: string
}): Promise<Paginated<Article>> {
  const and: object[] = [listable]
  if (options.where) and.push(options.where)
  const formats =
    options.formats ?? (options.families ? formatsInFamily(...options.families) : undefined)
  if (formats) and.push({ format: { in: formats } })
  if (options.exclude?.length) and.push({ id: { not_in: options.exclude } })
  return apiFind<Article>('articles', {
    where: whereParam({ and }),
    limit: options.limit ?? PAGE_SIZE,
    page: options.page ?? 1,
    sort: options.sort ?? '-publishedAt',
    depth: 2,
    // Lists show teasers. The body is most of each article's size.
    'select[body]': 'false',
  })
}

export async function getArticleByPath(section: SectionKey, slug: string): Promise<Article | null> {
  const result = await apiFind<Article>('articles', {
    where: whereParam({ and: [{ slug: { equals: slug } }, { section: { equals: section } }] }),
    limit: 1,
    depth: 3,
  })
  return result.docs[0] ?? null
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
  const latest = await findArticles({
    exclude: [article.id, ...combined.map((p) => p.id)],
    limit: limit - combined.length,
  })
  return [...combined, ...latest.docs]
}

export const getCategories = cache(async (): Promise<Category[]> => {
  const result = await apiFind<Category>('categories', {
    limit: 200,
    sort: 'order',
    depth: 1,
    pagination: 'false',
  })
  return result.docs
})

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const categories = await getCategories()
  return categories.find((c) => c.slug === slug) ?? null
}

export const getCategoryCounts = cache(async (): Promise<Map<number | string, number>> => {
  const result = await apiFind<Pick<Article, 'primaryCategory' | 'subcategory'>>('articles', {
    where: whereParam(listable),
    limit: 5000,
    pagination: 'false',
    depth: 0,
    'select[primaryCategory]': 'true',
    'select[subcategory]': 'true',
  })
  const counts = new Map<number | string, number>()
  const bump = (id: unknown) => {
    if (typeof id === 'number' || typeof id === 'string') counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  for (const doc of result.docs) {
    bump(doc.primaryCategory)
    bump(doc.subcategory)
  }
  return counts
})

export async function getTagBySlug(slug: string): Promise<Tag | null> {
  const result = await apiFind<Tag>('tags', {
    where: whereParam({ slug: { equals: slug } }),
    limit: 1,
  })
  return result.docs[0] ?? null
}

export async function getAuthors(): Promise<Author[]> {
  const result = await apiFind<Author>('authors', {
    limit: 200,
    sort: 'name',
    depth: 1,
    pagination: 'false',
  })
  return result.docs
}

export async function getAuthorBySlug(slug: string): Promise<Author | null> {
  const result = await apiFind<Author>('authors', {
    where: whereParam({ slug: { equals: slug } }),
    limit: 1,
    depth: 1,
  })
  return result.docs[0] ?? null
}

export async function getPageBySlug(slug: string): Promise<Page | null> {
  const result = await apiFind<Page>('pages', {
    where: whereParam({ slug: { equals: slug } }),
    limit: 1,
    depth: 2,
  })
  return result.docs[0] ?? null
}

export const getPages = cache(async (): Promise<Page[]> => {
  const result = await apiFind<Page>('pages', {
    limit: 100,
    sort: 'order',
    depth: 0,
    pagination: 'false',
  })
  return result.docs
})

export async function getGlossaryTerms(): Promise<GlossaryTerm[]> {
  const result = await apiFind<GlossaryTerm>('glossary-terms', {
    limit: 1000,
    sort: 'term',
    depth: 1,
    pagination: 'false',
  })
  return result.docs
}

export async function getGlossaryTermBySlug(slug: string): Promise<GlossaryTerm | null> {
  const result = await apiFind<GlossaryTerm>('glossary-terms', {
    where: whereParam({ slug: { equals: slug } }),
    limit: 1,
    depth: 2,
  })
  return result.docs[0] ?? null
}

export const getSoftwareCategories = cache(async (): Promise<SoftwareCategory[]> => {
  const result = await apiFind<SoftwareCategory>('software-categories', {
    limit: 100,
    sort: 'order',
    depth: 1,
    pagination: 'false',
  })
  return result.docs
})

export async function getProducts(where?: object): Promise<Product[]> {
  const result = await apiFind<Product>('products', {
    where: whereParam(where),
    limit: 200,
    sort: 'name',
    depth: 2,
    pagination: 'false',
  })
  return result.docs
}

export async function getVendors(where?: object): Promise<Vendor[]> {
  const result = await apiFind<Vendor>('vendors', {
    where: whereParam(where),
    limit: 200,
    sort: 'name',
    depth: 1,
    pagination: 'false',
  })
  return result.docs
}

export async function getComparisons(where?: object, limit = 50): Promise<Comparison[]> {
  const result = await apiFind<Comparison>('comparisons', {
    where: whereParam(where),
    limit,
    sort: '-publishedAt',
    depth: 2,
  })
  return result.docs
}

export async function findOneBySlug<T>(
  collection: 'vendors' | 'products' | 'comparisons' | 'software-categories',
  slug: string,
): Promise<T | null> {
  const result = await apiFind<T>(collection, {
    where: whereParam({ slug: { equals: slug } }),
    limit: 1,
    depth: 3,
  })
  return result.docs[0] ?? null
}

export type SearchResult = {
  id: number | string
  title: string
  path: string
  excerpt: string
  kind: string
  date?: string | null
}

export async function search(query: string, page = 1): Promise<Paginated<SearchResult>> {
  const terms = query.trim().slice(0, 120)
  if (!terms) return { docs: [], totalDocs: 0, totalPages: 0, page: 1, hasNextPage: false }
  const result = await apiFind<Record<string, unknown>>('search', {
    where: whereParam({
      or: [{ title: { like: terms } }, { excerpt: { like: terms } }, { keywords: { like: terms } }],
    }),
    sort: '-priority',
    limit: PAGE_SIZE,
    page,
    depth: 0,
  })
  return {
    ...result,
    docs: result.docs.map((doc) => ({
      id: doc.id as number | string,
      title: String(doc.title ?? ''),
      path: String(doc.path ?? '/'),
      excerpt: String(doc.excerpt ?? ''),
      kind: String(doc.kind ?? ''),
      date: (doc.date as string) ?? null,
    })),
  }
}

export function isNewsFormat(format?: FormatKey | null): boolean {
  return !!format && FORMATS[format].family === 'news'
}

export async function getNewsletterIssues(limit = 12): Promise<NewsletterIssue[]> {
  const result = await apiFind<NewsletterIssue>('newsletter-issues', {
    limit,
    sort: '-issueDate',
    depth: 0,
  })
  return result.docs
}

export async function getNewsletterIssueBySlug(slug: string): Promise<NewsletterIssue | null> {
  const result = await apiFind<NewsletterIssue>('newsletter-issues', {
    where: whereParam({ slug: { equals: slug } }),
    limit: 1,
    depth: 2,
  })
  return result.docs[0] ?? null
}

export async function listGlossaryParams(): Promise<Array<{ slug: string }>> {
  const result = await apiFind<GlossaryTerm>('glossary-terms', {
    limit: 500,
    depth: 0,
    'select[slug]': 'true',
  })
  return result.docs.filter((d) => d.slug).map((d) => ({ slug: d.slug }))
}

export async function listArticleParams(): Promise<Array<{ section: string; slug: string }>> {
  const result = await apiFind<Article>('articles', {
    where: whereParam({ _status: { equals: 'published' } }),
    limit: 200,
    sort: '-publishedAt',
    depth: 0,
    'select[slug]': 'true',
    'select[section]': 'true',
  })
  return result.docs
    .filter((d) => d.slug && d.section)
    .map((d) => ({ section: d.section as string, slug: d.slug }))
}

export async function findArticlePathBySlug(slug: string): Promise<string | null> {
  const result = await apiFind<Article>('articles', {
    where: whereParam({ slug: { equals: slug } }),
    limit: 1,
    depth: 0,
    'select[path]': 'true',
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
