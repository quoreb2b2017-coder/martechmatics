/**
 * Gives articles, topic hubs and listing pages a photo matched to their title.
 * Anything that already has an Unsplash photo is skipped, so it can be re-run
 * after the Unsplash hourly limit. Pass article slugs to redo their covers.
 */
import config from '@payload-config'
import { getPayload } from 'payload'

import { SECTIONS } from '@/lib/constants'
import type { Media } from '@/payload-types'
import { extractToc, type LexicalDoc } from '@/lib/text'
import { refreshCover, savePhoto } from '@/server/studio/photos'

const payload = await getPayload({ config })
const redo = (process.env.PHOTO_SLUGS ?? '').split(',').filter(Boolean)
const hasPhoto = (m: unknown) =>
  !!m && typeof m === 'object' && !!(m as Media).licenseNotes?.includes('unsplash:')

const jobs: { label: string; run: () => Promise<unknown> }[] = []

const articles = await payload.find({
  collection: 'articles',
  draft: true,
  limit: 500,
  depth: 1,
  overrideAccess: true,
})
for (const a of articles.docs)
  if (a.featuredImage && (redo.includes(a.slug ?? '') || !hasPhoto(a.featuredImage)))
    jobs.push({ label: `article ${a.slug}`, run: () => refreshCover(payload, a.id) })

for (const a of articles.docs) {
  if (a.bodyImage) continue
  const toc = extractToc(a.body as LexicalDoc).filter((t) => t.level === 2)
  const heading = toc[Math.floor(toc.length / 2)]?.text
  if (heading)
    jobs.push({
      label: `inside ${a.slug}`,
      run: async () => {
        const image = await savePhoto(
          payload,
          { title: heading, vertical: a.title, summary: a.standfirst ?? '' },
          `${a.slug}-inside`,
        )
        await payload.update({
          collection: 'articles',
          id: a.id,
          data: { bodyImage: image.id, _status: a._status },
          draft: a._status !== 'published',
          overrideAccess: true,
          // A photo does not change the editorial status.
          context: { seed: true },
        })
      },
    })
}

const used = new Set(
  articles.docs
    .filter((a) => a._status === 'published')
    .flatMap((a) => [a.primaryCategory, a.subcategory])
    .map((c) => (c && typeof c === 'object' ? c.id : c)),
)
type Target = { label: string; slug: string; title: string; vertical: string; summary: string }
const add = (t: Target, save: (image: string) => Promise<unknown>) =>
  jobs.push({
    label: `${t.label} ${t.slug}`,
    run: async () => {
      const brief = { title: t.title, vertical: t.vertical, summary: t.summary }
      const image = await savePhoto(payload, brief, `${t.label}-${t.slug}`)
      await save(image.id)
    },
  })

const all = { limit: 300, depth: 1, overrideAccess: true, pagination: false } as const
const categories = (await payload.find({ collection: 'categories', ...all })).docs
const pages = (await payload.find({ collection: 'pages', ...all })).docs
const terms = (await payload.find({ collection: 'glossary-terms', ...all })).docs
const software = (await payload.find({ collection: 'software-categories', ...all })).docs

const addCategory = (c: (typeof categories)[number]) =>
  add(
    {
      label: 'topic',
      slug: c.slug ?? c.id,
      title: c.name,
      vertical: c.parent && typeof c.parent === 'object' ? c.parent.name : 'Topic hub',
      summary: c.description,
    },
    (image) =>
      payload.update({ collection: 'categories', id: c.id, data: { image }, overrideAccess: true }),
  )
// Hubs readers can already see come first; the empty ones go last.
const bare = categories.filter((c) => !c.image)
bare.filter((c) => !c.parent || used.has(c.id)).forEach(addCategory)
for (const c of software)
  if (!c.image)
    add(
      {
        label: 'software',
        slug: c.slug ?? c.id,
        title: `${c.name} software`,
        vertical: 'Software category',
        summary: c.description,
      },
      (image) =>
        payload.update({
          collection: 'software-categories',
          id: c.id,
          data: { image },
          overrideAccess: true,
        }),
    )
for (const t of terms)
  if (!t.image)
    add(
      {
        label: 'glossary',
        slug: t.slug ?? t.id,
        title: t.term,
        vertical: 'Glossary',
        summary: t.shortDefinition,
      },
      (image) =>
        payload.update({
          collection: 'glossary-terms',
          id: t.id,
          data: { image, _status: t._status },
          overrideAccess: true,
          context: { seed: true },
        }),
    )
for (const p of pages)
  if (!p.image)
    add(
      {
        label: 'page',
        slug: p.slug ?? p.id,
        title: p.title,
        vertical: 'About the publication',
        summary: p.summary ?? '',
      },
      (image) =>
        payload.update({
          collection: 'pages',
          id: p.id,
          data: { image, _status: p._status },
          overrideAccess: true,
          context: { seed: true },
        }),
    )

const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
const listings = {
  news: ['Marketing technology news', SECTIONS.news.description],
  resources: ['Research and guides', 'How-to guides, frameworks, playbooks and explainers.'],
  software: ['Software comparisons', 'Comparing and evaluating marketing software and vendors.'],
  topics: ['All topics', 'The layers of a modern marketing technology stack.'],
  glossary: ['Glossary', 'Plain-language definitions of marketing technology terms.'],
  newsletter: ['Newsletters', 'A weekly email briefing on marketing technology.'],
  authors: ['Authors and editorial team', 'The writers and editors of the publication.'],
  search: ['Search', 'Finding articles, guides and terms.'],
} as const
for (const [key, [title, summary]] of Object.entries(listings))
  if (!settings.pageImages?.[key as keyof typeof listings])
    jobs.push({
      label: `page ${key}`,
      run: async () => {
        const image = await savePhoto(
          payload,
          { title, vertical: 'Page header', summary },
          `page-${key}`,
        )
        await payload.updateGlobal({
          slug: 'site-settings',
          data: { pageImages: { [key]: image.id } },
          overrideAccess: true,
        })
      },
    })

bare.filter((c) => c.parent && !used.has(c.id)).forEach(addCategory)

const wait = Number(process.env.PHOTO_WAIT_MINUTES) || 0
let waits = 0
for (let n = 0; n < jobs.length; n++) {
  const job = jobs[n]
  try {
    await job.run()
    console.log('OK', job.label)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.log('FAIL', job.label, message)
    if (!message.includes('hourly limit')) continue
    // Optionally wait for the limit to reset, then retry the same photo.
    if (!wait || ++waits > 40) break
    await new Promise((r) => setTimeout(r, wait * 60_000))
    n -= 1
  }
}
console.log('DONE')
process.exit(0)
