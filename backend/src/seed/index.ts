/**
 * Seeds a fresh MartechMatics database with the taxonomy, editorial desks,
 * policy pages, glossary and starter articles.
 *
 *   npm run seed            create anything missing (safe to re-run)
 *   SEED_FORCE=true npm run seed   allow running with NODE_ENV=production
 *                                  (only on a fresh production database)
 *
 * Every starter article is marked "Starter content: needs sign-off" and
 * carries an AI-assistance disclosure. An editor must review, edit and sign
 * off each one before launch (see docs/LAUNCH-CHECKLIST.md).
 */
import config from '@payload-config'
import { randomBytes } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getPayload, type Payload } from 'payload'

import type { LayerKey } from '@/lib/constants'

import { coverPng } from './covers'
import { GLOSSARY } from './glossary'
import { markdownToLexical, parseFrontMatter, type FrontMatter } from './markdown'
import { PILLARS, SOFTWARE_CATEGORIES, TAGS } from './taxonomy'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const context = { seed: true, disableRevalidate: true }

const str = (v: FrontMatter[string] | undefined) =>
  (Array.isArray(v) ? v.join(' ') : (v ?? '')).replace(/^['"]|['"]$/g, '')
const list = (v: FrontMatter[string] | undefined) => (Array.isArray(v) ? v : v ? [v] : [])
const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

async function findBySlug(
  payload: Payload,
  collection: Parameters<Payload['find']>[0]['collection'],
  slug: string,
) {
  const r = await payload.find({
    collection,
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
    draft: true,
    overrideAccess: true,
  })
  return r.docs[0] as { id: string } | undefined
}

async function upsert<T extends Record<string, unknown>>(
  payload: Payload,
  collection: Parameters<Payload['create']>[0]['collection'],
  slug: string,
  data: T,
): Promise<string> {
  const existing = await findBySlug(payload, collection as never, slug)
  if (existing) return existing.id
  const created = await payload.create({
    collection,
    data: data as never,
    overrideAccess: true,
    context,
  })
  return created.id as string
}

async function main() {
  if (process.env.NODE_ENV === 'production' && process.env.SEED_FORCE !== 'true') {
    console.error(
      'Refusing to seed with NODE_ENV=production. Set SEED_FORCE=true if this is a fresh production database.',
    )
    process.exit(1)
  }

  const payload = await getPayload({ config })
  const log = (msg: string) => payload.logger.info(`[seed] ${msg}`)

  /* Admin account ----------------------------------------------------- */
  const users = await payload.count({ collection: 'users', overrideAccess: true })
  if (users.totalDocs === 0) {
    const email = process.env.SEED_ADMIN_EMAIL || 'admin@martechmatics.local'
    const password = process.env.SEED_ADMIN_PASSWORD || randomBytes(12).toString('base64url')
    await payload.create({
      collection: 'users',
      data: { email, password, name: 'Site administrator', role: 'admin' },
      overrideAccess: true,
      context,
    })
    log(
      `Created admin user ${email}${process.env.SEED_ADMIN_PASSWORD ? '' : ` with password ${password} (change it after first login)`}`,
    )
  }

  /* Editorial desks ------------------------------------------------------ */
  const editorialDesk = await upsert(payload, 'authors', 'martechmatics-editorial', {
    name: 'MartechMatics Editorial',
    slug: 'martechmatics-editorial',
    kind: 'desk',
    shortBio:
      'Guides, explainers and analysis produced by the MartechMatics editorial team. Pieces credited to the desk are edited and checked under our editorial standards.',
  })
  await upsert(payload, 'authors', 'martechmatics-newsroom', {
    name: 'MartechMatics Newsroom',
    slug: 'martechmatics-newsroom',
    kind: 'desk',
    shortBio:
      'News reported by the MartechMatics newsroom from primary sources, checked by an editor before publication.',
  })
  log('Editorial desks ready')

  /* Taxonomy ------------------------------------------------------------- */
  const categoryIds = new Map<string, string>()
  for (const pillar of PILLARS) {
    const id = await upsert(payload, 'categories', pillar.slug, {
      name: pillar.name,
      shortName: pillar.shortName,
      slug: pillar.slug,
      section: pillar.section,
      layer: pillar.layer,
      order: pillar.order,
      description: pillar.description,
      readerQuestions: pillar.questions.map((question) => ({ question })),
    })
    categoryIds.set(pillar.slug, id)
    for (const [index, child] of pillar.children.entries()) {
      const childId = await upsert(payload, 'categories', child.slug, {
        name: child.name,
        slug: child.slug,
        parent: id,
        order: pillar.order + index + 1,
        description: child.description,
      })
      categoryIds.set(child.slug, childId)
    }
  }

  const softwareIds = new Map<string, string>()
  for (const sc of SOFTWARE_CATEGORIES) {
    const id = await upsert(payload, 'software-categories', sc.slug, {
      name: sc.name,
      slug: sc.slug,
      order: sc.order,
      description: sc.description,
      evaluationCriteria: sc.criteria,
      editorialCategory: categoryIds.get(sc.pillar),
    })
    softwareIds.set(sc.slug, id)
  }
  for (const pillar of PILLARS) {
    if (!pillar.software?.length) continue
    await payload.update({
      collection: 'categories',
      id: categoryIds.get(pillar.slug)!,
      data: { softwareCategories: pillar.software.map((s) => softwareIds.get(s)!).filter(Boolean) },
      overrideAccess: true,
      context,
    })
  }

  const tagIds = new Map<string, string>()
  for (const name of TAGS)
    tagIds.set(
      name,
      await upsert(payload, 'tags', slugify(name), { name, slug: slugify(name), kind: 'topic' }),
    )
  log('Taxonomy ready')

  /* Articles ------------------------------------------------------------- */
  const articleDir = path.join(dirname, 'content', 'articles')
  const files = readdirSync(articleDir)
    .filter((f) => f.endsWith('.md'))
    .sort()
  const articleIds = new Map<string, string>()
  const now = Date.now()

  for (const [index, file] of files.entries()) {
    const { data, body } = parseFrontMatter(readFileSync(path.join(articleDir, file), 'utf8'))
    const slug = str(data.slug)
    const existing = await findBySlug(payload, 'articles', slug)
    if (existing) {
      articleIds.set(slug, existing.id)
      continue
    }
    const pillarSlug = str(data.category)
    const pillar = PILLARS.find((p) => p.slug === pillarSlug)
    const cover = await coverPng(slug, (pillar?.layer ?? 'strategy') as LayerKey)
    const media = await payload.create({
      collection: 'media',
      data: {
        alt: `Abstract illustration of stacked horizontal bands, the MartechMatics cover style for ${pillar?.name ?? 'marketing technology'}`,
        credit: 'MartechMatics',
        license: 'owned',
      },
      file: { data: cover, mimetype: 'image/png', name: `${slug}-cover.png`, size: cover.length },
      overrideAccess: true,
      context,
    })

    const created = await payload.create({
      collection: 'articles',
      data: {
        title: str(data.title),
        slug,
        standfirst: str(data.standfirst),
        format: str(data.format) as never,
        primaryCategory: categoryIds.get(pillarSlug)!,
        subcategory: data.subcategory ? categoryIds.get(str(data.subcategory)) : undefined,
        tags: list(data.tags)
          .map((t) => tagIds.get(t))
          .filter((v): v is string => !!v),
        softwareCategories: list(data.softwareCategories)
          .map((s) => softwareIds.get(s))
          .filter((v): v is string => !!v),
        authors: [editorialDesk],
        featuredImage: media.id,
        body: markdownToLexical(body) as never,
        keyTakeaways: list(data.takeaways).map((point) => ({ point })),
        aiAssistance: {
          used: true,
          description:
            'This piece was drafted with the help of AI tools as part of our launch library. A MartechMatics editor reviewed, edited and checked it before publication.',
        },
        workflowStatus: 'published',
        // Starter pieces are dated when they are seeded, never backdated.
        publishedAt: new Date(now - index * 60_000).toISOString(),
        starterContent: true,
        internalNotes:
          'Starter content created by the setup script. Review, edit, fact-check, add a reviewer and untick "Starter content" before launch.',
        _status: 'published',
      },
      overrideAccess: true,
      context,
    })
    articleIds.set(slug, created.id as string)
    log(`Article: ${slug}`)
  }

  /* Glossary --------------------------------------------------------------- */
  const termIds = new Map<string, string>()
  for (const t of GLOSSARY) {
    termIds.set(
      t.slug,
      await upsert(payload, 'glossary-terms', t.slug, {
        term: t.term,
        slug: t.slug,
        abbreviation: t.abbreviation,
        shortDefinition: t.short,
        body: markdownToLexical(t.body),
        category: categoryIds.get(t.category),
        relatedArticles: (t.articles ?? []).map((a) => articleIds.get(a)).filter(Boolean),
        authors: [editorialDesk],
        starterContent: true,
        publishedAt: new Date().toISOString(),
        lastReviewedAt: new Date().toISOString(),
        _status: 'published',
      }),
    )
  }
  for (const t of GLOSSARY) {
    await payload.update({
      collection: 'glossary-terms',
      id: termIds.get(t.slug)!,
      data: { relatedTerms: t.related.map((r) => termIds.get(r)).filter((v): v is string => !!v) },
      overrideAccess: true,
      context,
    })
  }
  log('Glossary ready')

  /* Pages -------------------------------------------------------------------- */
  const pageDir = path.join(dirname, 'content', 'pages')
  for (const file of readdirSync(pageDir).filter((f) => f.endsWith('.md'))) {
    const { data, body } = parseFrontMatter(readFileSync(path.join(pageDir, file), 'utf8'))
    await upsert(payload, 'pages', str(data.slug), {
      title: str(data.title),
      slug: str(data.slug),
      summary: str(data.summary),
      group: str(data.group) || 'company',
      template: str(data.template) || 'standard',
      order: Number(str(data.order) || 100),
      body: markdownToLexical(body),
      needsLegalReview: str(data.legal) === 'true',
      lastReviewedAt: new Date().toISOString(),
      _status: 'published',
    })
  }
  log('Pages ready')

  /* Globals ------------------------------------------------------------------ */
  const settings = await payload.findGlobal({ slug: 'site-settings', overrideAccess: true })
  if (!settings.newsletters?.length) {
    await payload.updateGlobal({
      slug: 'site-settings',
      data: {
        newsletters: [
          {
            key: 'briefing',
            name: 'The MartechMatics Briefing',
            frequency: 'Weekly',
            description:
              'The most important marketing technology developments of the week, with context from our editors and links to the reporting behind each item.',
            defaultSelected: true,
          },
        ],
        consentPolicyVersion: '1',
        // Listed but hidden until an administrator confirms each domain and ticks "verified".
        publications: [
          {
            name: 'Demandmatics',
            url: 'https://demandmatics.com',
            focus: 'B2B demand generation',
            verified: false,
          },
          {
            name: 'ABMmatics',
            url: 'https://abmmatics.com',
            focus: 'Account-based marketing',
            verified: false,
          },
          {
            name: 'Intentmatics',
            url: 'https://intentmatics.ai',
            focus: 'Intent data and buyer signals',
            verified: false,
          },
          {
            name: 'CFOmatics',
            url: 'https://cfomatics.com',
            focus: 'Finance leadership',
            verified: false,
          },
          {
            name: 'HRmatics',
            url: 'https://hrmatics.net',
            focus: 'HR and people operations',
            verified: false,
          },
          {
            name: 'Healthmatics',
            url: 'https://healthmatics.net',
            focus: 'Healthcare business and technology',
            verified: false,
          },
          {
            name: 'ITmatics News',
            url: 'https://itmaticsnews.com',
            focus: 'IT leadership',
            verified: false,
          },
          {
            name: 'CyberSentry360',
            url: 'https://cybersentry360.com',
            focus: 'Cybersecurity',
            verified: false,
          },
          {
            name: 'Compare Bazaar',
            url: 'https://compare-bazaar.com',
            focus: 'Business software comparisons',
            verified: false,
          },
        ],
      },
      overrideAccess: true,
      context,
    })
  }

  const home = await payload.findGlobal({ slug: 'homepage', overrideAccess: true, depth: 0 })
  if (!home.leadStories?.length) {
    const lead = ['martech-stack-sprawl', 'intent-data-types-explained', 'mql-sql-framework']
      .map((s) => articleIds.get(s))
      .filter((v): v is string => !!v)
    await payload.updateGlobal({
      slug: 'homepage',
      data: { leadStories: lead },
      overrideAccess: true,
      context,
    })
  }
  log('Globals ready')
  log('Done. Every starter piece is flagged for editorial sign-off before launch.')
  process.exit(0)
}

// Top-level await: `payload run` exits as soon as the module finishes loading.
try {
  await main()
} catch (error) {
  console.error(error)
  process.exit(1)
}
