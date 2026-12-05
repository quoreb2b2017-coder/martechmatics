import type { Payload } from 'payload'

import type { Category, Media } from '@/payload-types'

import { StudioError } from './claude'
import { findPhoto, type Cover, type PhotoBrief } from './image'

export const photoUsed = (payload: Payload) => async (id: string) => {
  const { totalDocs } = await payload.count({
    collection: 'media',
    where: { licenseNotes: { contains: `pixabay:${id} ` } },
    overrideAccess: true,
  })
  return totalDocs > 0
}

export const photoMedia = (photo: NonNullable<Cover['photo']>) => ({
  alt: photo.alt,
  caption: photo.caption,
  credit: photo.credit,
  creditUrl: photo.creditUrl,
  license: 'licensed' as const,
  licenseNotes: photo.notes,
  externalUrl: photo.externalUrl,
})

/** Finds a photo for the brief and stores it, replacing `current` when given. */
export async function savePhoto(
  payload: Payload,
  brief: PhotoBrief,
  name: string,
  current?: Media | null,
): Promise<Media> {
  const cover = await findPhoto(brief, photoUsed(payload)).catch((error: unknown) => {
    if (error instanceof StudioError) throw error
    throw new StudioError(error instanceof Error ? error.message : 'Photo search failed.')
  })
  const data = photoMedia(cover.photo!)
  // Keep the existing file. The site renders the Pixabay link, not a downloaded copy.
  if (current) return payload.update({ collection: 'media', id: current.id, data, overrideAccess: true })
  return payload.create({
    collection: 'media',
    data,
    file: {
      data: cover.data,
      mimetype: cover.mimetype,
      name: `${name}-pixabay.png`,
      size: cover.data.length,
    },
    overrideAccess: true,
  })
}

/** New cover for one article, chosen from its title, section and summary. */
export async function refreshCover(payload: Payload, id: string) {
  const { docs } = await payload.find({
    collection: 'articles',
    where: { id: { equals: id } },
    draft: true,
    depth: 1,
    limit: 1,
    overrideAccess: true,
  })
  const article = docs[0]
  if (!article) throw new StudioError('That article no longer exists.')
  const image = article.featuredImage
  if (!image || typeof image !== 'object')
    throw new StudioError('Add a featured image to the article first.')
  const { totalDocs } = await payload.count({
    collection: 'articles',
    where: { and: [{ featuredImage: { equals: image.id } }, { id: { not_equals: id } }] },
    overrideAccess: true,
  })
  if (totalDocs) throw new StudioError('This cover is shared with another article.')
  return savePhoto(
    payload,
    {
      title: article.title,
      vertical: (article.primaryCategory as Category | undefined)?.name ?? '',
      summary: article.standfirst ?? '',
    },
    article.slug || 'cover',
    image,
  )
}
