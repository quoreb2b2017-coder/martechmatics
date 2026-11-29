import type { MetadataRoute } from 'next'

import { SITE } from '@/lib/constants'

export default function robots(): MetadataRoute.Robots {
  const production = process.env.VERCEL_ENV
    ? process.env.VERCEL_ENV === 'production'
    : process.env.NODE_ENV === 'production'
  // Staging and preview deployments are never indexed.
  if (!production || !SITE.url.includes('martechmatics.com')) {
    return { rules: [{ userAgent: '*', disallow: '/' }] }
  }
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin',
          '/api',
          '/preview',
          '/search',
          '/newsletter/confirm',
          '/newsletter/unsubscribe',
        ],
      },
    ],
    sitemap: [`${SITE.url}/sitemap.xml`, `${SITE.url}/news-sitemap.xml`],
    host: SITE.url,
  }
}
