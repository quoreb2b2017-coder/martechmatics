import type { MetadataRoute } from 'next'

import { SITE } from '@/lib/constants'

export default function robots(): MetadataRoute.Robots {
  const production = process.env.VERCEL_ENV
    ? process.env.VERCEL_ENV === 'production'
    : process.env.NODE_ENV === 'production'
  // Staging and preview deployments are never indexed.
  // The API host keeps the admin; the public site has its own host (FRONTEND_URL).
  const apiHost =
    !!process.env.FRONTEND_URL && new URL(process.env.FRONTEND_URL).host !== new URL(SITE.url).host
  if (!production || apiHost || !SITE.url.includes('martechmatics.com')) {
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
