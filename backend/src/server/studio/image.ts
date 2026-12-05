import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

import sharp from 'sharp'

import type { LayerKey } from '@/lib/constants'
import { coverPng } from '@/seed/covers'

export const imageReady = () => !!process.env.OPENAI_API_KEY?.trim()
const imageModel = () => process.env.OPENAI_IMAGE_MODEL?.trim() || 'gpt-image-1'

export const photoReady = () => true

export type Cover = {
  data: Buffer
  mimetype: string
  ext: string
  ai: boolean
  warning?: string
  photo?: {
    id: string
    alt: string
    caption: string
    credit: string
    creditUrl: string
    notes: string
    externalUrl?: string
  }
}

/** What a picture is for. The photo is matched to this, not just to a keyword. */
export type PhotoBrief = { title: string; vertical: string; summary: string }

type PixabayLink = { id: string; url: string; page: string }

const linkCache = new Map<string, PixabayLink[]>()

async function searchPixabayLinks(query: string): Promise<PixabayLink[]> {
  const key = query.toLowerCase()
  const cached = linkCache.get(key)
  if (cached) return cached
  const endpoint = `https://pixabay.com/images/search/${encodeURIComponent(query)}/?orientation=horizontal`
  const { stdout } = await promisify(execFile)(
    'curl',
    [
      '-sS',
      '-L',
      '--max-time',
      '25',
      '-A',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      '-H',
      'Accept: text/html',
      '-w',
      '\n%{http_code}',
      endpoint,
    ],
    { maxBuffer: 8_000_000, windowsHide: true },
  )
  const marker = stdout.lastIndexOf('\n')
  const status = Number(stdout.slice(marker + 1).trim())
  const html = stdout.slice(0, marker)
  if (status === 429) throw new Error('Pixabay rate limit reached, try again in a minute')
  if (status !== 200) throw new Error(`Pixabay search error ${status}`)
  const ranked: { link: PixabayLink; score: number }[] = []
  const seen = new Set<string>()
  for (const match of html.matchAll(
    /https:\/\/cdn\.pixabay\.com\/photo\/[0-9/]+\/([a-z0-9-]+)_1280\.jpg/gi,
  )) {
    const slug = match[1]
    const id = slug.match(/-(\d+)$/)?.[1]
    const score = id ? photoScore(slug, query) : -1
    if (!id || seen.has(id) || score < 1 || /icon|logo|symbol|button/i.test(slug)) continue
    seen.add(id)
    ranked.push({
      score,
      link: { id, url: match[0], page: `https://pixabay.com/photos/${slug}/` },
    })
  }
  const links = ranked.sort((a, b) => b.score - a.score).map((item) => item.link)
  linkCache.set(key, links)
  return links
}

/** A Pixabay photo link for this headline. The image file stays on Pixabay. */
export async function findPixabayLink(
  brief: PhotoBrief,
  isUsed: (id: string) => Promise<boolean>,
): Promise<PixabayLink & { alt: string }> {
  for (const query of plainQueries(brief)) {
    const links = await searchPixabayLinks(query)
    for (const link of links) {
      if (await isUsed(link.id)) continue
      return { ...link, alt: `Photo illustrating ${brief.title}`.slice(0, 180) }
    }
  }
  throw new Error(`no Pixabay photo for "${brief.title}"`)
}

/** A photo slug that is about a different subject is never used as a cover. */
const OFF_TOPIC =
  /surgery|hospital|doctor|medical|nurse|patient|car|vehicle|automobile|taxi|food|fruit|rice|pizza|cake|animal|flower|mountain|beach|wedding|fashion|charm|dog|cat|bird|horse|forest|ocean|sport|football|baby|church|kitchen|garden|robot/

function photoScore(slug: string, query: string): number {
  const name = slug.replace(/-/g, ' ')
  if (OFF_TOPIC.test(name)) return -1
  let score = 0
  for (const word of query.toLowerCase().split(/\s+/)) {
    if (word.length > 2 && (name.includes(word) || (word === 'analytics' && name.includes('analysis'))))
      score += 3
  }
  return score
}

/** Photographic scenes a reader can connect to the piece. Order is specific first. */
const SCENES: [RegExp, string][] = [
  [/dmarc|unsubscribe|bulk sender|inbox|\bemail\b/, 'email laptop'],
  [/google ads|linkedin|advertis|programmatic/, 'advertising laptop'],
  [/generative ai|artificial intelligence/, 'artificial intelligence'],
  [/governance|compliance/, 'cyber security'],
  [/privacy|consent/, 'data privacy'],
  [/buying committee/, 'business meeting'],
  [/target account|account list|account selection|account-based|\babm\b/, 'business meeting'],
  [/nurture|lifecycle/, 'email marketing'],
  [/syndication/, 'content marketing'],
  [/intent/, 'data analytics'],
  [/attribution/, 'marketing analytics'],
  [/\brouting\b/, 'customer service'],
  [/qualification|mql|sql|lead scoring/, 'sales laptop'],
  [/customer data|\bcdp\b/, 'server'],
  [/customer experience/, 'customer service'],
  [/enrichment/, 'database computer'],
  [/crm|revenue operation|revops/, 'crm laptop'],
  [/predictive|analytics|dashboard|measurement/, 'analytics laptop'],
  [/automation|workflow/, 'computer office'],
  [/stack|martech|software/, 'technology computer'],
  [/glossary|definition|policy|terms/, 'notebook business'],
  [/newsletter|author|about/, 'office team'],
  [/news/, 'news'],
]

function plainQueries(b: PhotoBrief): string[] {
  const title = `${b.title} ${b.vertical}`.toLowerCase()
  const fromTitle = SCENES.find(([rule]) => rule.test(title))
  if (fromTitle) return [fromTitle[1]]
  const fromSummary = SCENES.find(([rule]) => rule.test(`${title} ${b.summary}`.toLowerCase()))
  return [fromSummary ? fromSummary[1] : 'business laptop']
}

/** Stores the Pixabay link. A tiny local file exists only so the media record can be saved. */
export async function findPhoto(
  brief: PhotoBrief,
  isUsed: (id: string) => Promise<boolean>,
): Promise<Cover> {
  const link = await findPixabayLink(brief, isUsed)
  const data = await sharp({
    create: { width: 16, height: 9, channels: 3, background: '#14172a' },
  })
    .png()
    .toBuffer()
  return {
    data,
    mimetype: 'image/png',
    ext: 'png',
    ai: false,
    photo: {
      id: link.id,
      alt: link.alt,
      caption: '',
      credit: 'Pixabay',
      creditUrl: link.page,
      notes: `Pixabay Content License. pixabay:${link.id} ${link.page}`,
      externalUrl: link.url,
    },
  }
}

/**
 * Pixabay photo matched to the headline. Each article keeps a different
 * photo. If Pixabay has nothing usable, the topic illustration is the backup.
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
      return house(error instanceof Error ? error.message : 'Pixabay failed')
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
