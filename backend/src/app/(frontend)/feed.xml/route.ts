import { rssFeed } from '@/lib/feeds'
import { findArticles } from '@/lib/queries'

export const revalidate = 600

export async function GET(): Promise<Response> {
  const { docs } = await findArticles({ limit: 30 })
  return new Response(rssFeed(docs), {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=600',
    },
  })
}
