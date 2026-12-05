import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const production = process.env.NODE_ENV === 'production'

/**
 * Content security policy for the public site. Next.js needs inline scripts
 * for hydration; everything else is locked to this origin plus the analytics
 * providers the CMS can switch on. Add an ad server's domains here before
 * enabling ads. See docs/SECURITY.md for a nonce-based hardening option.
 */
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
  ...(production ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }] : []),
]

const s3Host = process.env.S3_PUBLIC_HOST
const imageHosts: NonNullable<NextConfig['images']>['remotePatterns'] = []
const mediaOrigin = process.env.NEXT_PUBLIC_MEDIA_URL
if (mediaOrigin) {
  const mediaUrl = new URL(mediaOrigin)
  imageHosts.push({
    protocol: mediaUrl.protocol === 'https:' ? 'https' : 'http',
    hostname: mediaUrl.hostname,
    ...(mediaUrl.port ? { port: mediaUrl.port } : {}),
    pathname: '/api/media/**',
  })
}
imageHosts.push({ protocol: 'https', hostname: 'cdn.pixabay.com' })
if (s3Host) imageHosts.push({ protocol: 'https', hostname: s3Host })
if (process.env.CLOUDINARY_CLOUD_NAME) {
  imageHosts.push({ protocol: 'https', hostname: 'res.cloudinary.com' })
}

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The Docker image sets NEXT_OUTPUT=standalone; Vercel does not need it.
  output: process.env.NEXT_OUTPUT === 'standalone' ? 'standalone' : undefined,
  images: {
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== 'production',
    localPatterns: [{ pathname: '/api/media/file/**' }, { pathname: '/**' }],
    remotePatterns: imageHosts,
    formats: ['image/avif', 'image/webp'],
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      {
        source: '/admin/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Cache-Control', value: 'no-store' },
        ],
      },
      // The CMS admin manages its own scripts and styles; apply CSP to the public site only.
      { source: '/((?!admin|api).*)', headers: [{ key: 'Content-Security-Policy', value: csp }] },
    ]
  },
  async redirects() {
    return [
      { source: '/do-not-sell', destination: '/privacy-choices', permanent: true },
      { source: '/do-not-sell-my-info', destination: '/privacy-choices', permanent: true },
      { source: '/rss', destination: '/feed.xml', permanent: true },
      { source: '/feed', destination: '/feed.xml', permanent: true },
      { source: '/team', destination: '/authors', permanent: true },
      { source: '/advertising', destination: '/advertise', permanent: true },
    ]
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }
    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
