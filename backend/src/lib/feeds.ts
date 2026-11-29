import type { Article } from '@/payload-types'

import { SITE } from './constants'
import { authorsOf, pillarOf } from './docs'
import { absoluteUrl } from './urls'

const xml = (value: string) =>
  value.replace(
    /[<>&'"]/g,
    (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c] as string,
  )

export function rssFeed(articles: Article[]): string {
  const items = articles
    .filter((a) => a.publishedAt && a.path)
    .map((a) => {
      const url = absoluteUrl(a.path!)
      const authors = authorsOf(a)
        .map((p) => p.name)
        .join(', ')
      const category = pillarOf(a)?.name
      return `    <item>
      <title>${xml(a.title)}</title>
      <link>${xml(url)}</link>
      <guid isPermaLink="true">${xml(url)}</guid>
      <pubDate>${new Date(a.publishedAt!).toUTCString()}</pubDate>
      <description>${xml(a.standfirst)}</description>${authors ? `\n      <dc:creator>${xml(authors)}</dc:creator>` : ''}${category ? `\n      <category>${xml(category)}</category>` : ''}
    </item>`
    })
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${xml(SITE.name)}</title>
    <link>${SITE.url}</link>
    <description>${xml(SITE.description)}</description>
    <language>en</language>
    <atom:link href="${SITE.url}/feed.xml" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>`
}

export function newsSitemap(articles: Article[]): string {
  const urls = articles
    .filter((a) => a.publishedAt && a.path)
    .map(
      (a) => `  <url>
    <loc>${xml(absoluteUrl(a.path!))}</loc>
    <news:news>
      <news:publication><news:name>${xml(SITE.name)}</news:name><news:language>en</news:language></news:publication>
      <news:publication_date>${new Date(a.publishedAt!).toISOString()}</news:publication_date>
      <news:title>${xml(a.title)}</news:title>
    </news:news>
  </url>`,
    )
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${urls}
</urlset>`
}
