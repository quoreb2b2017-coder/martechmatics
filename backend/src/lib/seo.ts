import type { Metadata } from 'next'

import type { Media } from '@/payload-types'

import { SITE } from './constants'
import { mediaUrl } from './docs'
import { absoluteUrl } from './urls'

type SeoFields =
  | {
      title?: string | null
      description?: string | null
      canonicalUrl?: string | null
      socialImage?: Media | number | null
      noIndex?: boolean | null
    }
  | null
  | undefined

export function buildMetadata(args: {
  title: string
  description?: string | null
  path: string
  seo?: SeoFields
  image?: Media | number | null
  type?: 'website' | 'article' | 'profile'
  publishedTime?: string | null
  modifiedTime?: string | null
  authors?: string[]
  section?: string
  tags?: string[]
  noIndex?: boolean
}): Metadata {
  const title = args.seo?.title || args.title
  const description = args.seo?.description || args.description || SITE.description
  const canonical = args.seo?.canonicalUrl || absoluteUrl(args.path)
  const socialImage =
    typeof args.seo?.socialImage === 'object' && args.seo?.socialImage ? args.seo.socialImage : null
  const fallbackImage = typeof args.image === 'object' && args.image ? args.image : null
  const imageMedia = socialImage ?? fallbackImage
  const imageUrl = imageMedia ? mediaUrl(imageMedia, 'og') : null
  const images = imageUrl
    ? [{ url: absoluteUrl(imageUrl), width: 1200, height: 630, alt: imageMedia?.alt ?? '' }]
    : [{ url: absoluteUrl('/og-default.png'), width: 1200, height: 630, alt: SITE.name }]
  const noIndex = args.noIndex || !!args.seo?.noIndex

  return {
    title,
    description,
    alternates: { canonical },
    robots: noIndex
      ? { index: false, follow: true }
      : { index: true, follow: true, 'max-image-preview': 'large' },
    openGraph: {
      type: args.type ?? 'website',
      url: canonical,
      siteName: SITE.name,
      title,
      description,
      locale: SITE.locale,
      images,
      ...(args.type === 'article'
        ? {
            publishedTime: args.publishedTime ?? undefined,
            modifiedTime: args.modifiedTime ?? undefined,
            authors: args.authors,
            section: args.section,
            tags: args.tags,
          }
        : {}),
    },
    twitter: { card: 'summary_large_image', title, description, images: images.map((i) => i.url) },
  }
}
