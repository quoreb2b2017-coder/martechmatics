import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  GlobalAfterChangeHook,
  PayloadRequest,
} from 'payload'

/**
 * On-demand revalidation. Pages also revalidate on a timer as a safety net
 * (see `revalidate` exports in the route files), so a missed call only delays
 * an update rather than losing it.
 */

async function revalidate(
  req: PayloadRequest,
  targets: Array<[string, 'page' | 'layout' | undefined]>,
) {
  if (req.context?.disableRevalidate || req.context?.seed) return
  try {
    const { revalidatePath } = await import('next/cache')
    for (const [path, type] of targets) revalidatePath(path, type)
  } catch (error) {
    // Outside a Next.js request (scripts, jobs) there is no cache to clear.
    req.payload.logger.debug({ msg: 'Skipped revalidation', error: String(error) })
  }
}

const LISTING_PAGES: Array<[string, 'page' | 'layout' | undefined]> = [
  ['/', 'page'],
  ['/[section]', 'page'],
  ['/news', 'page'],
  ['/resources', 'page'],
  ['/software', 'page'],
  ['/topics', 'page'],
  ['/topics/[slug]', 'page'],
  ['/tags/[slug]', 'page'],
  ['/authors/[slug]', 'page'],
  ['/software/[category]', 'page'],
  ['/feed.xml', undefined],
  ['/news-sitemap.xml', undefined],
  ['/sitemap.xml', undefined],
]

export const revalidateArticle: CollectionAfterChangeHook = async ({ doc, previousDoc, req }) => {
  const wasLive = previousDoc?._status === 'published'
  const isLive = doc?._status === 'published'
  if (!wasLive && !isLive) return doc
  const targets: Array<[string, 'page' | 'layout' | undefined]> = [...LISTING_PAGES]
  if (doc?.path) targets.push([doc.path, 'page'])
  if (previousDoc?.path && previousDoc.path !== doc?.path) targets.push([previousDoc.path, 'page'])
  await revalidate(req, targets)
  return doc
}

export const revalidateArticleDelete: CollectionAfterDeleteHook = async ({ doc, req }) => {
  const targets: Array<[string, 'page' | 'layout' | undefined]> = [...LISTING_PAGES]
  if (doc?.path) targets.push([doc.path, 'page'])
  await revalidate(req, targets)
  return doc
}

/** For collections whose documents have their own page plus appear in listings. */
export const revalidateDocAndListings =
  (listingPaths: string[]): CollectionAfterChangeHook =>
  async ({ doc, previousDoc, req }) => {
    const targets: Array<[string, 'page' | 'layout' | undefined]> = listingPaths.map((p) => [
      p,
      'page',
    ])
    if (doc?.path) targets.push([doc.path, 'page'])
    if (previousDoc?.path && previousDoc.path !== doc?.path)
      targets.push([previousDoc.path, 'page'])
    targets.push(['/sitemap.xml', undefined])
    await revalidate(req, targets)
    return doc
  }

/** Global settings and navigation affect every page. */
export const revalidateEverything: GlobalAfterChangeHook = async ({ doc, req }) => {
  await revalidate(req, [['/', 'layout']])
  return doc
}

export const revalidateEverythingOnChange: CollectionAfterChangeHook = async ({ doc, req }) => {
  await revalidate(req, [['/', 'layout']])
  return doc
}
