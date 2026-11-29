import type { Article, Author, GlossaryTerm, Media } from '@/payload-types'

import { FORMATS, SITE } from './constants'
import { mediaUrl } from './docs'
import { absoluteUrl, safeExternalUrl } from './urls'

/**
 * Structured data builders. They describe only what is true on the page:
 * no ratings, no review scores, no invented organization facts.
 */

type Json = Record<string, unknown>

export const ORG_ID = `${SITE.url}/#organization`
export const SITE_ID = `${SITE.url}/#website`

export function organizationJsonLd(args: {
  logoUrl?: string
  sameAs?: string[]
  legalName?: string | null
}): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'NewsMediaOrganization',
    '@id': ORG_ID,
    name: SITE.name,
    url: SITE.url,
    ...(args.legalName ? { legalName: args.legalName } : {}),
    logo: { '@type': 'ImageObject', url: args.logoUrl ?? absoluteUrl('/logo.png') },
    sameAs: args.sameAs?.length ? args.sameAs : undefined,
    publishingPrinciples: absoluteUrl('/editorial-standards'),
    correctionsPolicy: absoluteUrl('/corrections-policy'),
    ethicsPolicy: absoluteUrl('/editorial-standards'),
    actionableFeedbackPolicy: absoluteUrl('/contact'),
    masthead: absoluteUrl('/authors'),
    ownershipFundingInfo: absoluteUrl('/about'),
  }
}

export function websiteJsonLd(): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': SITE_ID,
    name: SITE.name,
    url: SITE.url,
    publisher: { '@id': ORG_ID },
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${SITE.url}/search?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  }
}

export function personOrDesk(author: Author): Json {
  const url = absoluteUrl(author.path || `/authors/${author.slug}`)
  if (author.kind === 'desk') return { '@type': 'Organization', name: author.name, url }
  const sameAs = (author.links ?? []).map((l) => safeExternalUrl(l.url)).filter(Boolean)
  return {
    '@type': 'Person',
    name: author.name,
    url,
    ...(author.jobTitle ? { jobTitle: author.jobTitle } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  }
}

export function articleJsonLd(article: Article, authors: Author[], image: Media | null): Json {
  const schemaType = FORMATS[article.format]?.schemaType ?? 'Article'
  const imageUrl = image ? mediaUrl(image, 'hero') : null
  const url = absoluteUrl(article.path || '/')
  const isSponsored = article.sponsorship?.status && article.sponsorship.status !== 'none'
  return {
    '@context': 'https://schema.org',
    '@type': schemaType,
    '@id': `${url}#article`,
    mainEntityOfPage: url,
    url,
    headline: article.title,
    description: article.standfirst,
    datePublished: article.publishedAt ?? undefined,
    dateModified: article.lastSubstantiveUpdateAt ?? article.publishedAt ?? undefined,
    author: authors.map(personOrDesk),
    publisher: { '@id': ORG_ID },
    isAccessibleForFree: true,
    inLanguage: 'en',
    ...(imageUrl ? { image: [absoluteUrl(imageUrl)] } : {}),
    ...(article.readingTime ? { timeRequired: `PT${article.readingTime}M` } : {}),
    ...(isSponsored && article.sponsorship?.sponsorName
      ? { sponsor: { '@type': 'Organization', name: article.sponsorship.sponsorName } }
      : {}),
    ...(article.corrections?.length
      ? {
          correction: article.corrections.map((c) => ({
            '@type': 'CorrectionComment',
            text: c.note,
            datePublished: c.date,
          })),
        }
      : {}),
  }
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  }
}

export function definedTermJsonLd(term: GlossaryTerm): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'DefinedTerm',
    name: term.term,
    ...(term.abbreviation ? { alternateName: term.abbreviation } : {}),
    description: term.shortDefinition,
    url: absoluteUrl(term.path || `/glossary/${term.slug}`),
    inDefinedTermSet: {
      '@type': 'DefinedTermSet',
      name: `${SITE.name} glossary`,
      url: absoluteUrl('/glossary'),
    },
  }
}

export function itemListJsonLd(name: string, items: { name: string; path: string }[]): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: absoluteUrl(item.path),
      name: item.name,
    })),
  }
}

/** Serializes JSON-LD safely for a script tag. */
export function serializeJsonLd(data: Json | Json[]): string {
  return JSON.stringify(data, (_key, value) => (value === undefined ? undefined : value)).replace(
    /</g,
    '\\u003c',
  )
}
