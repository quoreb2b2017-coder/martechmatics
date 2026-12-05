import type { Payload } from 'payload'

import { FORMATS, type LayerKey } from '@/lib/constants'
import { AUTO_FORMATS, draftProblems, STUDIO_TONES, stripLinks } from '@/lib/studio'
import { slugify, truncate } from '@/lib/text'
import type { Category, ContentQueue } from '@/payload-types'
import { coverCaption } from '@/seed/covers'
import { markdownToLexical } from '@/seed/markdown'

import { askClaude, StudioError, type ClaudeResult } from './claude'
import { makeCover } from './image'
import { photoMedia, photoUsed } from './photos'
import { autoCheck, discoverTopic } from './research'

type Draft = {
  title: string
  standfirst: string
  body: string
  takeaways: string[]
  metaTitle: string
  metaDescription: string
  tags: string[]
  imagePrompt: string
  imageAlt: string
  claimsToCheck: string[]
}

const text = { type: 'string' }
const strings = { type: 'array', items: text }
const draftFields = {
  title: text,
  standfirst: text,
  body: text,
  takeaways: strings,
  metaTitle: text,
  metaDescription: text,
  tags: strings,
  imagePrompt: text,
  imageAlt: text,
  claimsToCheck: strings,
}
const DRAFT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: draftFields,
  required: Object.keys(draftFields),
}

const SYSTEM = `You draft articles for MartechMatics, an independent B2B publication on marketing technology, demand generation, revenue operations, data and AI. Readers are marketing and revenue operations professionals.

Accuracy rules, because this is journalism:
- Unless research notes are supplied, you have no live sources. Never invent statistics, studies, quotes, customers, prices, dates or product features. If a point needs data, explain the reasoning instead.
- Name a vendor only for widely known, stable facts. Stay vendor neutral.
- List every factual claim an editor should verify in claimsToCheck.

Writing: specific, practical and original. Vary sentence length. No filler openings, no hype, and no em dashes.

Fields:
- title: specific headline, at most 110 characters.
- standfirst: one or two sentences, at most 280 characters.
- body: 900 to 1300 words of Markdown. Use "## " and "### " headings, paragraphs, "- " and "1. " lists, **bold** sparingly, and a table only if it helps. Do not repeat the title. Do not write links, images, HTML or code fences.
- takeaways: three to five short points.
- metaTitle: at most 60 characters. metaDescription: 120 to 155 characters.
- tags: up to four, chosen only from the supplied tag list.
- imagePrompt: one sentence describing a specific illustration of this article's topic, using objects or a diagram a reader would connect to the headline. Not a generic office, meeting or abstract stripes. imageAlt: plain description of that image.`

async function write(
  item: ContentQueue,
  pillar: Category,
  tagNames: string[],
  revise = '',
): Promise<ClaudeResult<Draft>> {
  const prompt = `Format: ${FORMATS[item.format].label}
Section: ${pillar.name}
Topic: ${item.topic}
Keywords: ${item.keywords || 'none supplied'}
Tone: ${STUDIO_TONES[item.tone].prompt}
Editor instructions: ${item.instructions || 'none'}
${item.research ? `Research notes. Use these for any specific fact, name the publisher in the sentence, leave out the bracketed numbers, and add no other specifics:\n${item.research}\n` : ''}Tag list: ${tagNames.join(', ')}${revise}`
  const ask = (extra = '') =>
    askClaude<Draft>({
      system: SYSTEM,
      prompt: prompt + extra,
      schema: DRAFT_SCHEMA,
      effort: 'high',
    })

  const first = await ask()
  const problems = draftProblems(first.data)
  if (!problems.length) return first

  const second = await ask(
    `\n\nAn earlier draft failed these checks: ${problems.join(' ')}\nWrite the full article again with them fixed. Earlier draft:\n${JSON.stringify(first.data)}`,
  )
  const left = draftProblems(second.data)
  if (left.length) throw new StudioError(`The draft failed quality checks twice. ${left.join(' ')}`)
  return { ...second, input: first.input + second.input, output: first.output + second.output }
}

async function freeSlug(payload: Payload, title: string): Promise<string> {
  const base = slugify(title)
  for (let n = 1; n < 50; n++) {
    const slug = n === 1 ? base : `${base}-${n}`
    const { totalDocs } = await payload.count({
      collection: 'articles',
      where: { slug: { equals: slug } },
      overrideAccess: true,
    })
    if (!totalDocs) return slug
  }
  return `${base}-${Date.now()}`
}

const idOf = (v: string | { id: string } | null | undefined) =>
  v && typeof v === 'object' ? v.id : (v ?? undefined)

async function check(payload: Payload, item: ContentQueue, draft: Draft) {
  const { docs } = await payload.find({
    collection: 'articles',
    sort: '-createdAt',
    limit: 300,
    depth: 0,
    overrideAccess: true,
  })
  return autoCheck({
    ...draft,
    research: item.research ?? '',
    covered: docs.map((a) => a.title),
  })
}

async function createArticle(payload: Payload, item: ContentQueue) {
  const [pillar, tags, desk] = await Promise.all([
    payload.findByID({
      collection: 'categories',
      id: idOf(item.pillar)!,
      depth: 0,
      overrideAccess: true,
    }),
    payload.find({ collection: 'tags', limit: 200, depth: 0, overrideAccess: true }),
    payload.find({
      collection: 'authors',
      where: { slug: { equals: 'martechmatics-editorial' } },
      limit: 1,
      overrideAccess: true,
    }),
  ])
  if (!desk.docs[0])
    throw new StudioError('The "MartechMatics Editorial" author is missing. Run the seed script.')

  const tagNames = tags.docs.map((t) => t.name)
  let result = await write(item, pillar, tagNames)
  let held: string[] = []
  if (item.autopilot && autopublishOn()) {
    if (AUTO_FORMATS.includes(item.format as never)) {
      held = await check(payload, item, result.data)
      if (held.length) {
        const again = await write(
          item,
          pillar,
          tagNames,
          `

A standards editor rejected the last draft: ${held.join(' ')}
Write the full article again. Remove every claim they questioned unless the research notes support it. Last draft:
${JSON.stringify(result.data)}`,
        )
        held = await check(payload, item, again.data)
        result = {
          ...again,
          input: result.input + again.input,
          output: result.output + again.output,
        }
      }
    } else held = ['This format needs a named editor.']
  }
  const draft = result.data
  const slug = await freeSlug(payload, draft.title)
  const notes = [
    `AI studio draft (${result.model}). Verify before approval:`,
    ...draft.claimsToCheck.map((c) => `- ${c}`),
  ]

  let mediaId: string | undefined
  if (item.withImage) {
    const cover = await makeCover(
      draft.imagePrompt,
      { title: draft.title, vertical: pillar.name, summary: draft.standfirst },
      slug,
      (pillar.layer ?? 'strategy') as LayerKey,
      photoUsed(payload),
    )
    const media = await payload.create({
      collection: 'media',
      data: {
        ...(cover.photo
          ? photoMedia(cover.photo)
          : cover.ai
            ? {
                alt: draft.imageAlt,
                credit: 'AI-generated illustration',
                license: 'ai-generated' as const,
              }
            : {
                alt: coverCaption(draft.title),
                credit: 'MartechMatics',
                license: 'owned' as const,
              }),
      },
      file: {
        data: cover.data,
        mimetype: cover.mimetype,
        name: `${slug}-cover.${cover.ext}`,
        size: cover.data.length,
      },
      overrideAccess: true,
    })
    mediaId = media.id
    if (cover.warning) notes.push(`Cover uses house artwork: ${cover.warning}.`)
  }

  const wanted = new Set(draft.tags.map((t) => t.toLowerCase()))
  const article = await payload.create({
    collection: 'articles',
    draft: true,
    data: {
      title: draft.title,
      slug,
      standfirst: draft.standfirst,
      format: item.format,
      primaryCategory: pillar.id,
      authors: [desk.docs[0].id],
      tags: tags.docs
        .filter((t) => wanted.has(t.name.toLowerCase()))
        .slice(0, 4)
        .map((t) => t.id),
      featuredImage: mediaId,
      body: markdownToLexical(stripLinks(draft.body)) as never,
      keyTakeaways: draft.takeaways.slice(0, 5).map((point) => ({ point })),
      sources: sourcesOf(item).map((s) => ({
        title: s.title.slice(0, 200),
        url: s.url,
        kind: 'background' as const,
      })),
      aiAssistance: {
        used: true,
        description: 'This piece was drafted with the help of AI tools.',
      },
      seo: {
        title: truncate(draft.metaTitle, 60),
        description: truncate(draft.metaDescription, 155),
      },
      workflowStatus: 'editorial-review',
      internalNotes: notes.join('\n'),
      createdBy: idOf(item.createdBy),
      _status: 'draft',
    },
    overrideAccess: true,
    // Writer rights only; see applyEditorialRules in Articles.
    context: { studio: true },
  })
  return { article, result, notes, held }
}

const sourcesOf = (item: ContentQueue) =>
  Array.isArray(item.sources)
    ? (item.sources as { title?: unknown; url?: unknown }[]).flatMap((s) =>
        typeof s?.title === 'string' && typeof s.url === 'string'
          ? [{ title: s.title || s.url, url: s.url }]
          : [],
      )
    : []

export const autopublishOn = () => process.env.STUDIO_AUTOPUBLISH === 'true'

/** Publishes a topic automation found itself, if the automatic check passes. */
async function publishUnreviewed(
  payload: Payload,
  item: ContentQueue,
  { article, notes, held }: Awaited<ReturnType<typeof createArticle>>,
) {
  const update = (data: object, draft: boolean) =>
    payload.update({
      collection: 'articles',
      id: article.id,
      draft,
      depth: 0,
      data: data as never,
      overrideAccess: true,
      context: { studio: true, autopublish: true },
    })
  if (held.length) {
    await update(
      {
        internalNotes: [
          ...notes,
          'Held by the automatic check:',
          ...held.map((h) => `- ${h}`),
        ].join('\n'),
      },
      true,
    )
    return false
  }
  await update({ workflowStatus: 'approved' }, true)
  await update(
    {
      _status: 'published',
      internalNotes: [...notes, 'Published automatically. No person reviewed it first.'].join('\n'),
      aiAssistance: {
        used: true,
        description:
          'AI tools researched, wrote and published this piece. An automated check compared it with the sources listed. No editor reviewed it before publication. If you see a mistake, please tell us.',
      },
    },
    false,
  )
  return true
}

/** Claims one topic, drafts it and records the outcome. */
export async function runQueueItem(payload: Payload, id: string) {
  const { docs } = await payload.find({
    collection: 'content-queue',
    where: { id: { equals: id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const item = docs[0]
  if (!item) throw new StudioError('That topic no longer exists.')

  // Conditional update, so two runs cannot pay for the same topic.
  const claimed = await payload.db.updateOne({
    collection: 'content-queue',
    where: { and: [{ id: { equals: id } }, { status: { in: ['queued', 'failed'] } }] },
    data: { status: 'processing', startedAt: new Date().toISOString(), error: null },
  })
  if (!claimed) throw new StudioError('That topic is already generating or finished.')

  try {
    const created = await createArticle(payload, item)
    const { article, result } = created
    let error: string | null = null
    if (item.autopilot && autopublishOn()) {
      // The draft is safe in Approvals whatever happens here.
      try {
        if (!(await publishUnreviewed(payload, item, created)))
          error = 'Held for review. See the internal notes on the article.'
      } catch (e) {
        payload.logger.error({ msg: 'Autopublish failed', id, error: String(e) })
        error = `Draft saved, but not published: ${e instanceof Error ? e.message : 'unknown error'}`
      }
    }
    return await payload.update({
      collection: 'content-queue',
      id,
      depth: 0,
      data: {
        status: 'done',
        article: article.id,
        model: result.model,
        inputTokens: result.input,
        outputTokens: result.output,
        error: error?.slice(0, 1000) ?? null,
      },
      overrideAccess: true,
    })
  } catch (error) {
    const message =
      error instanceof StudioError
        ? error.message
        : `Unexpected error: ${error instanceof Error ? error.message : 'unknown'}`
    payload.logger.error({ msg: 'AI studio run failed', id, error: String(error) })
    await payload.update({
      collection: 'content-queue',
      id,
      data: { status: 'failed', error: message.slice(0, 1000) },
      overrideAccess: true,
    })
    throw new StudioError(message)
  }
}

let running = false

/**
 * Daily automation: frees stuck topics, drafts a few, and prunes old analytics.
 * With an empty queue it finds its own topics.
 */
export async function runAutopilot(payload: Payload) {
  if (running) throw new StudioError('Automation is already running.')
  running = true
  try {
    return await autopilot(payload)
  } finally {
    running = false
  }
}

async function autopilot(payload: Payload) {
  await payload.update({
    collection: 'content-queue',
    where: {
      and: [
        { status: { equals: 'processing' } },
        { startedAt: { less_than: new Date(Date.now() - 30 * 60_000).toISOString() } },
      ],
    },
    data: { status: 'failed', error: 'Interrupted before it finished. Run it again.' },
    overrideAccess: true,
  })
  await payload.delete({
    collection: 'site-events',
    where: { createdAt: { less_than: new Date(Date.now() - 395 * 86_400_000).toISOString() } },
    overrideAccess: true,
  })
  const limit = Math.min(Math.max(Math.floor(Number(process.env.STUDIO_DAILY_LIMIT)) || 1, 1), 10)
  const { docs } = await payload.find({
    collection: 'content-queue',
    where: { status: { equals: 'queued' } },
    sort: 'createdAt',
    limit,
    depth: 0,
    overrideAccess: true,
  })
  let done = 0
  for (const item of docs) {
    try {
      await runQueueItem(payload, item.id)
      done += 1
    } catch {
      // Recorded on the topic; carry on with the next one.
    }
  }
  if (docs.length) return { attempted: docs.length, done }

  for (let n = 0; n < limit; n++) {
    try {
      await runQueueItem(payload, (await discoverTopic(payload)).id)
      done += 1
    } catch (error) {
      payload.logger.error({ msg: 'Autopilot topic failed', error: String(error) })
      if (limit === 1) throw error
    }
  }
  return { attempted: limit, done }
}

/** Topic ideas for a pillar, avoiding what is already covered. */
export async function suggestTopics(payload: Payload, pillarId: string, focus: string) {
  const [pillars, articles, queue] = await Promise.all([
    payload.find({
      collection: 'categories',
      where: { id: { equals: pillarId } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    }),
    payload.find({ collection: 'articles', limit: 200, depth: 0, overrideAccess: true }),
    payload.find({ collection: 'content-queue', limit: 200, depth: 0, overrideAccess: true }),
  ])
  const pillar = pillars.docs[0]
  if (!pillar) throw new StudioError('Choose a section first.')
  const covered = [...articles.docs.map((a) => a.title), ...queue.docs.map((q) => q.topic)]
  const { data } = await askClaude<{ ideas: { topic: string; keywords: string; why: string }[] }>({
    system:
      'You plan evergreen editorial topics for MartechMatics, a vendor-neutral B2B marketing technology publication. You cannot see live search data, so never claim search volumes or that something is trending now.',
    prompt: `Section: ${pillar.name}. ${pillar.description ?? ''}
Focus from the editor: ${focus || 'none'}
Already covered, do not repeat:
${covered.map((t) => `- ${t}`).join('\n')}

Suggest eight distinct topics. For each give the topic as a working headline, three to five comma separated search keywords, and one sentence on why readers need it.`,
    schema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        ideas: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            properties: { topic: text, keywords: text, why: text },
            required: ['topic', 'keywords', 'why'],
          },
        },
      },
      required: ['ideas'],
    },
    effort: 'medium',
  })
  return data.ideas
}
