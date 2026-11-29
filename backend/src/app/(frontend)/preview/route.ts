import { draftMode } from 'next/headers'
import { redirect } from 'next/navigation'

/**
 * Enters preview mode for signed-in CMS users only. The session is checked
 * against the API, so a preview link is useless without an account.
 * On the CMS host the cookie is sent with this request. The public site is a
 * different origin, so staff preview stays on the CMS host.
 */
export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const path = url.searchParams.get('path') || '/'
  if (!path.startsWith('/') || path.startsWith('//'))
    return new Response('Invalid path', { status: 400 })

  const api = (process.env.PAYLOAD_API_URL || url.origin).replace(/\/$/, '')
  const me = await fetch(`${api}/api/users/me`, {
    headers: { cookie: request.headers.get('cookie') ?? '' },
    cache: 'no-store',
  })
  const body = me.ok ? ((await me.json()) as { user?: unknown }) : null
  if (!body?.user) return new Response('Sign in to the CMS to preview drafts.', { status: 403 })

  const draft = await draftMode()
  draft.enable()
  redirect(path)
}
