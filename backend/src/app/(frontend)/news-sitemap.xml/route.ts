import { newsSitemap } from '@/lib/feeds'
import { findArticles } from '@/lib/queries'

export const revalidate = 300

/** Google News sitemap: news-family stories from the last 48 hours. */
export async function GET(): Promise<Response> {
  const since = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString()
  const { docs } = await findArticles({
    families: ['news'],
    where: { publishedAt: { greater_than: since } },
    limit: 1000,
  })
  return new Response(newsSitemap(docs), {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  })
}
