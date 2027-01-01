import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const production = process.env.NODE_ENV === 'production'

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${production ? '' : " 'unsafe-eval'"} https://plausible.io https://www.googletagmanager.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://plausible.io https://www.google-analytics.com https://*.google-analytics.com",
  "frame-src 'self' https://www.youtube-nocookie.com https://player.vimeo.com",
  "frame-ancestors 'self'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  ...(production ? ['upgrade-insecure-requests'] : []),
].join('; ')

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), interest-cohort=(), browsing-topics=()' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  ...(production
    ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }]
    : []),
]

const mediaOrigin = process.env.NEXT_PUBLIC_MEDIA_URL || 'http://localhost:3000'
const mediaUrl = new URL(mediaOrigin)

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== 'production',
    remotePatterns: [
      {
        protocol: mediaUrl.protocol === 'https:' ? 'https' : 'http',
        hostname: mediaUrl.hostname,
        ...(mediaUrl.port ? { port: mediaUrl.port } : {}),
        pathname: '/api/media/**',
      },
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: 'cdn.pixabay.com' },
    ],
    // WebP encodes several times faster than AVIF, so a new image appears sooner.
    formats: ['image/webp'],
    // Media files get a new name when replaced, so optimized copies can live long.
    minimumCacheTTL: 60 * 60 * 24 * 31,
  },
  async headers() {
    return [{ source: '/:path*', headers: [...securityHeaders, { key: 'Content-Security-Policy', value: csp }] }]
  },
  async redirects() {
    const api = (process.env.PAYLOAD_API_URL || 'http://localhost:3000').replace(/\/$/, '')
    return [
      // The dashboard runs in the backend app.
      { source: '/admin/:path*', destination: `${api}/admin/:path*`, permanent: false },
      { source: '/do-not-sell', destination: '/privacy-choices', permanent: true },
      { source: '/do-not-sell-my-info', destination: '/privacy-choices', permanent: true },
      { source: '/rss', destination: '/feed.xml', permanent: true },
      { source: '/feed', destination: '/feed.xml', permanent: true },
      { source: '/team', destination: '/authors', permanent: true },
      { source: '/advertising', destination: '/advertise', permanent: true },
    ]
  },
  turbopack: {
    root: path.resolve(dirname, '..'),
  },
}

export default nextConfig
