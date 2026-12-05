/**
 * Replaces each article cover with a Pixabay photo matched to that headline.
 * A photo already used on another article is skipped, so every cover stays unique.
 *
 *   npx cross-env NODE_OPTIONS=--no-deprecation payload run src/seed/refresh-covers.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'

import { photoReady } from '@/server/studio/image'
import { refreshCover } from '@/server/studio/photos'

if (!photoReady()) {
  console.error('PIXABAY_API_KEY is not set in backend/.env')
  process.exit(1)
}

const payload = await getPayload({ config })
const { docs } = await payload.find({
  collection: 'articles',
  depth: 0,
  limit: 200,
  pagination: false,
  overrideAccess: true,
})

for (const article of docs) {
  try {
    await refreshCover(payload, article.id)
    console.log(`cover ${article.slug}`)
  } catch (error) {
    console.error(`fail ${article.slug}: ${error instanceof Error ? error.message : error}`)
  }
}

process.exit(0)
