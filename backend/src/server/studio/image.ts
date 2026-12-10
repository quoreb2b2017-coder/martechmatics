import sharp from 'sharp'

import type { LayerKey } from '@/lib/constants'
import { coverPng } from '@/seed/covers'

import { askClaude } from './claude'

export const imageReady = () => !!process.env.OPENAI_API_KEY?.trim()
const imageModel = () => process.env.OPENAI_IMAGE_MODEL?.trim() || 'gpt-image-1'

export const photoReady = () => !!process.env.UNSPLASH_ACCESS_KEY?.trim()

export type Cover = {
  data: Buffer
  mimetype: string
  ext: string
  ai: boolean
  warning?: string
  photo?: { id: string; alt: string; credit: string; creditUrl: string; notes: string }
}

type UnsplashPhoto = {
  id: string
  alt_description: string | null
  urls: { raw: string }
  links: { html: string; download_location: string }
  user: { name: string; links: { html: string } }
}

const UTM = 'utm_source=martechmatics&utm_medium=referral'

/** What a picture is for. The photo is matched to this, not just to a keyword. */
export type PhotoBrief = { title: string; vertical: string; summary: string }

const api = async <T>(path: string): Promise<T> => {
  const res = await fetch(path.startsWith('http') ? path : `https://api.unsplash.com${path}`, {
    headers: {
      Authorization: `Client-ID ${process.env.UNSPLASH_ACCESS_KEY!.trim()}`,
      'Accept-Version': 'v1',
    },
    signal: AbortSignal.timeout(20_000),
  })
  if (res.status === 403 || res.status === 429)
    throw new Error('Unsplash hourly limit reached, try again in an hour')
  if (!res.ok) throw new Error(`Unsplash error ${res.status}`)
  return (await res.json()) as T
}

async function imageBytes(raw: string, params: Record<string, string>): Promise<Buffer> {
  const url = new URL(raw)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  const res = await fetch(url, { signal: AbortSignal.timeout(60_000) })
  if (!res.ok) throw new Error(`Unsplash photo error ${res.status}`)
  return Buffer.from(await res.arrayBuffer())
}

/** Claude turns the title into scenes to search for, one per attempt. */
async function photoQueries(b: PhotoBrief): Promise<string[]> {
  const { data } = await askClaude<{ queries: string[] }>({
    system:
      'You are photo editor of a B2B marketing technology magazine. You search a stock photo library.',
    prompt: `Title: ${b.title}\nSection: ${b.vertical}\nSummary: ${b.summary}

Give two search queries, best first, two to four plain words each. Each names a concrete, photographable scene or object that tells a reader what this particular piece is about. Avoid generic offices, handshakes, meetings and whiteboards unless the piece is about them. No brand names.`,
    schema: {
      type: 'object',
      additionalProperties: false,
      properties: { queries: { type: 'array', items: { type: 'string' } } },
      required: ['queries'],
    },
    effort: 'low',
  })
  return data.queries.slice(0, 2)
}

/** Searches by topic, then has Claude look at the candidates and choose. */
export async function findPhoto(
  brief: PhotoBrief,
  isUsed: (id: string) => Promise<boolean>,
): Promise<Cover> {
  const queries = await photoQueries(brief)
  for (const [n, query] of queries.entries()) {
    const params = new URLSearchParams({
      query,
      orientation: 'landscape',
      content_filter: 'high',
      per_page: '20',
    })
    const { results } = await api<{ results: UnsplashPhoto[] }>(`/search/photos?${params}`)
    const free: UnsplashPhoto[] = []
    for (const p of results) if (free.length < 10 && !(await isUsed(p.id))) free.push(p)
    if (!free.length) continue
    const thumbs = await Promise.all(
      free.map(async (p) =>
        (await imageBytes(p.urls.raw, { w: '360', q: '60', fm: 'jpg' })).toString('base64'),
      ),
    )
    const { data: pick } = await askClaude<{ choice: number; alt: string }>({
      system:
        'You are photo editor of a B2B marketing technology magazine. Choose the cover that best fits the piece.',
      prompt: `Title: ${brief.title}\nSection: ${brief.vertical}\nSummary: ${brief.summary}

Judge relevance to this title first, then composition and a modern, professional look. Reject photos with prominent logos, brand names, readable unrelated text or a dated look. Reply with the photo number and alt text describing only what the chosen photo shows, under 120 characters.${n === queries.length - 1 ? ' You must choose one.' : ' Reply -1 if none is a good fit.'}`,
      images: thumbs,
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: { choice: { type: 'integer' }, alt: { type: 'string' } },
        required: ['choice', 'alt'],
      },
      effort: 'low',
    })
    const photo = free[pick.choice]
    if (!photo) continue
    const data = await sharp(
      await imageBytes(photo.urls.raw, { w: '1800', h: '1125', fit: 'crop', q: '85', fm: 'jpg' }),
    )
      .webp({ quality: 86 })
      .toBuffer()
    // Unsplash requires this ping whenever a photo is used.
    await api(photo.links.download_location).catch(() => undefined)
    return {
      data,
      mimetype: 'image/webp',
      ext: 'webp',
      ai: false,
      photo: {
        id: photo.id,
        alt: pick.alt.trim() || photo.alt_description?.trim() || `Photo illustrating ${query}`,
        credit: `${photo.user.name} / Unsplash`,
        creditUrl: `${photo.user.links.html}?${UTM}`,
        notes: `Unsplash License. unsplash:${photo.id} ${photo.links.html}`,
      },
    }
  }
  throw new Error(`no suitable Unsplash photo for "${queries.join('", "')}"`)
}

/**
 * Unsplash photo when UNSPLASH_ACCESS_KEY is set, else an AI cover when
 * OPENAI_API_KEY is set, otherwise the house topic artwork. An image
 * failure never loses the article: it falls back and reports why.
 * (Claude writes text only, so images need a separate service.)
 */
export async function makeCover(
  prompt: string,
  brief: PhotoBrief,
  slug: string,
  layer: LayerKey,
  isUsed: (id: string) => Promise<boolean>,
): Promise<Cover> {
  const house = async (warning?: string): Promise<Cover> => ({
    data: await coverPng(slug, layer, brief.title),
    mimetype: 'image/png',
    ext: 'png',
    ai: false,
    warning,
  })
  if (photoReady()) {
    try {
      return await findPhoto(brief, isUsed)
    } catch (error) {
      return house(error instanceof Error ? error.message : 'Unsplash failed')
    }
  }
  if (!imageReady()) return house()
  try {
    const res = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY!.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: imageModel(),
        prompt: `Editorial illustration for a B2B marketing technology magazine. The subject is specifically: ${brief.title}. ${prompt} Show objects or a diagram a reader would connect to this topic alone. Do not draw a generic office, meeting, handshake, laptop, whiteboard, or abstract stripes. No text, letters, numbers, logos, brand marks or watermarks. Make the composition distinct from a typical business stock photo.`,
        size: '1536x1024',
        n: 1,
      }),
      signal: AbortSignal.timeout(180_000),
    })
    const body = (await res.json()) as {
      data?: { b64_json?: string }[]
      error?: { message?: string }
    }
    const b64 = body.data?.[0]?.b64_json
    if (!res.ok || !b64)
      return house(
        `image service error ${res.status}, ${body.error?.message ?? 'no image returned'}`,
      )
    const data = await sharp(Buffer.from(b64, 'base64')).webp({ quality: 86 }).toBuffer()
    return { data, mimetype: 'image/webp', ext: 'webp', ai: true }
  } catch (error) {
    return house(
      `image service failed, ${error instanceof Error ? error.message : 'unknown error'}`,
    )
  }
}
