import { NextResponse, type NextRequest } from 'next/server'

/**
 * In production the public site runs on its own host (FRONTEND_URL). This app
 * keeps the admin, the API and staff previews, and sends readers who land on
 * a public page here to the same page on the site, so search engines see one
 * copy. Staff in preview mode stay here to see drafts.
 */
export function proxy(request: NextRequest) {
  const site = process.env.FRONTEND_URL?.replace(/\/$/, '')
  if (!site || new URL(site).host === request.nextUrl.host) return NextResponse.next()
  if (request.cookies.has('__prerender_bypass')) return NextResponse.next()
  const { pathname, search } = request.nextUrl
  return NextResponse.redirect(`${site}${pathname}${search}`, 308)
}

export const config = {
  matcher: [
    '/((?!admin|api|_next|preview|robots\.txt|icon\.svg|favicon\.ico|logo\.png|og-default\.png).*)',
  ],
}
