import type { Article, Author, Category, Media } from '@/payload-types'

import { LAYERS, type LayerKey } from './constants'

/** Returns a populated relationship, or null when it is only an id. */
export function populated<T extends { id: number | string }>(
  value: T | number | string | null | undefined,
): T | null {
  return value && typeof value === 'object' ? value : null
}

export function populatedMany<T extends { id: number | string }>(
  values: Array<T | number | string> | null | undefined,
): T[] {
  return (values ?? []).filter((v): v is T => !!v && typeof v === 'object')
}

export function layerOf(category: Category | null | undefined): LayerKey {
  const layer = category?.layer as LayerKey | undefined
  return layer && layer in LAYERS ? layer : 'strategy'
}

export function pillarOf(article: Article): Category | null {
  return populated(article.primaryCategory as Category | number)
}

export function authorsOf(article: { authors?: Array<Author | number> | null }): Author[] {
  return populatedMany(article.authors as Array<Author | number>)
}

export function mediaOf(value: Media | number | null | undefined): Media | null {
  return populated(value)
}

/** Picks the best stored size for a media document. */
export function mediaUrl(
  media: Media | null | undefined,
  size?: 'thumb' | 'card' | 'hero' | 'og',
): string | null {
  if (!media) return null
  const sized = size ? media.sizes?.[size]?.url : null
  return absoluteMediaUrl(sized || media.url || null)
}

/** The public site is a separate app, so its images must point at the API. */
function absoluteMediaUrl(url: string | null): string | null {
  if (!url) return null
  const origin = process.env.NEXT_PUBLIC_MEDIA_URL?.replace(/\/$/, '')
  if (!origin) return url
  if (url.startsWith('/')) return `${origin}${url}`
  try {
    const parsed = new URL(url)
    if (parsed.pathname.startsWith('/api/media/')) return `${origin}${parsed.pathname}${parsed.search}`
  } catch {
    return url
  }
  return url
}

export function mediaDims(
  media: Media | null | undefined,
  size?: 'thumb' | 'card' | 'hero' | 'og',
) {
  const s = size ? media?.sizes?.[size] : null
  return {
    width: (s?.width ?? media?.width ?? 1600) as number,
    height: (s?.height ?? media?.height ?? 900) as number,
  }
}
