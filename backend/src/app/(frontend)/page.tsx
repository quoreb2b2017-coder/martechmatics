import type { Metadata } from 'next'
import { Photo } from '@/components/Photo'
import Link from 'next/link'

import { AdSlot } from '@/components/AdSlot'
import { EmptyState, SectionHead } from '@/components/Common'
import { FormatTag } from '@/components/Labels'
import { NewsletterBlock } from '@/components/Newsletter'
import { StackMap } from '@/components/StackMap'
import { Story } from '@/components/Story'
import type { Article, Comparison, GlossaryTerm, Product, Vendor } from '@/payload-types'
import { SITE } from '@/lib/constants'
import { formatDay } from '@/lib/dates'
import { mediaOf, mediaUrl } from '@/lib/docs'
import {
  findArticles,
  getCategories,
  getCategoryCounts,
  getComparisons,
  getHomepage,
  getSiteSettings,
} from '@/lib/queries'
import { buildMetadata } from '@/lib/seo'

export const revalidate = 600

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings()
  return {
    ...buildMetadata({
      title: `${SITE.name}: ${(settings.tagline || SITE.tagline).replace(/\.$/, '')}`,
      description: settings.description,
      path: '/',
    }),
    title: { absolute: `${SITE.name}: ${(settings.tagline || SITE.tagline).replace(/\.$/, '')}` },
  }
}

const isArticle = (v: unknown): v is Article =>
  !!v && typeof v === 'object' && 'standfirst' in v && 'format' in v

/** Takes curated picks first, then fills remaining slots with unused recent pieces. */
function fill(
  curated: Article[],
  fallback: Article[],
  used: Set<string>,
  count: number,
): Article[] {
  const out: Article[] = []
  for (const a of [...curated, ...fallback]) {
    if (out.length >= count) break
    if (used.has(a.id)) continue
    used.add(a.id)
    out.push(a)
  }
  return out
}

type SoftwareItem =
  | { kind: 'article'; doc: Article }
  | { kind: 'comparison'; doc: Comparison }
  | { kind: 'vendor'; doc: Vendor }
  | { kind: 'product'; doc: Product }

export default async function HomePage() {
  const [
    home,
    settings,
    latest,
    analysisPool,
    resourcePool,
    softwarePool,
    comparisons,
    categories,
    counts,
  ] = await Promise.all([
    getHomepage(),
    getSiteSettings(),
    findArticles({ limit: 16 }),
    findArticles({ families: ['analysis', 'opinion'], limit: 12 }),
    findArticles({ families: ['resource', 'research'], limit: 12 }),
    findArticles({ families: ['software'], limit: 8 }),
    getComparisons(undefined, 4),
    getCategories(),
    getCategoryCounts(),
  ])

  if (latest.totalDocs === 0) {
    return (
      <div className="container band">
        <EmptyState title="Nothing is published yet">
          <p>
            Stories appear here as soon as editors publish them. Sign in to the{' '}
            {/* The CMS has its own root layout, so a full page load is correct here. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/admin">CMS</a> to publish the first piece.
          </p>
        </EmptyState>
      </div>
    )
  }

  const hubs = categories.filter(
    (c) => !c.parent && (counts.get(c.id) ?? 0) > 0 && mediaUrl(mediaOf(c.image), 'card'),
  )

  const used = new Set<string>()
  const leadCurated = (home.leadStories ?? []).filter(isArticle)
  const [hero, ...secondary] = fill(leadCurated, latest.docs, used, 3)

  const newsFirst = latest.docs.filter((a) => ['breaking-news', 'news'].includes(a.format))
  const railIsNews = newsFirst.length >= 3
  // The rail is an index of what is new, so it may repeat pieces shown further down.
  const rail = (railIsNews ? newsFirst : latest.docs).filter((a) => !used.has(a.id)).slice(0, 6)

  const picks = fill(
    (home.editorsPicks ?? []).filter(isArticle),
    [...resourcePool.docs, ...analysisPool.docs],
    used,
    4,
  )
  const analysis = fill((home.analysis ?? []).filter(isArticle), analysisPool.docs, used, 4)
  const research = fill(
    (home.research ?? []).map((r) => r.value).filter(isArticle),
    resourcePool.docs,
    used,
    4,
  )
  const glossaryPicks = (home.research ?? [])
    .map((r) => r.value)
    .filter((v): v is GlossaryTerm => !!v && typeof v === 'object' && 'term' in v)

  const softwareCurated: SoftwareItem[] = (home.software ?? [])
    .map((s): SoftwareItem | null => {
      const v = s.value
      if (!v || typeof v !== 'object') return null
      if (s.relationTo === 'articles') return { kind: 'article', doc: v as Article }
      if (s.relationTo === 'comparisons') return { kind: 'comparison', doc: v as Comparison }
      if (s.relationTo === 'vendors') return { kind: 'vendor', doc: v as Vendor }
      return { kind: 'product', doc: v as Product }
    })
    .filter((s): s is SoftwareItem => !!s)
  const software: SoftwareItem[] = softwareCurated.length
    ? softwareCurated
    : [
        ...comparisons.map((c) => ({ kind: 'comparison' as const, doc: c })),
        ...softwarePool.docs
          .filter((a) => !used.has(a.id))
          .map((a) => ({ kind: 'article' as const, doc: a })),
      ].slice(0, 4)

  return (
    <>
      <h1 className="visually-hidden">
        {SITE.name}: {settings.tagline || SITE.tagline}
      </h1>

      <section className="container mosaic" aria-labelledby="lead-heading">
        <h2 id="lead-heading" className="visually-hidden">
          Top stories
        </h2>
        {hero ? (
          <Story article={hero} variant="cover" heading="h3" showStandfirst priority />
        ) : null}
        {secondary.map((a) => (
          <Story key={a.id} article={a} variant="cover" heading="h3" priority />
        ))}
      </section>

      {rail.length ? (
        <section className="container latest" aria-labelledby="latest-heading">
          <SectionHead
            id="latest-heading"
            title={railIsNews ? 'Latest news' : 'Latest'}
            link={{ href: railIsNews ? '/news' : '/resources', label: 'View all' }}
          />
          <div className="latest__grid">
            {rail.map((a) => (
              <Story key={a.id} article={a} variant="compact" />
            ))}
          </div>
        </section>
      ) : null}

      {hubs.length ? (
        <section className="band band--ink" aria-labelledby="verticals-heading">
          <div className="container">
            <SectionHead
              id="verticals-heading"
              title="Browse by topic"
              description="Every area of B2B marketing technology we cover, each with its own guides and analysis."
              link={{ href: '/topics', label: 'All topics' }}
            />
            <div className={`tiles${hubs.length % 4 && hubs.length % 3 === 0 ? ' tiles--3' : ''}`}>
              {hubs.map((c) => (
                <Link key={c.id} className="tile" href={c.path || `/topics/${c.slug}`}>
                  <Photo
                    src={mediaUrl(mediaOf(c.image), 'card')!}
                    alt=""
                    fill
                    sizes="(min-width: 64rem) 420px, 50vw"
                  />
                  <strong>{c.name}</strong>
                  <span>
                    {counts.get(c.id)} {counts.get(c.id) === 1 ? 'article' : 'articles'}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {picks.length ? (
        <section className="container band" aria-labelledby="picks-heading">
          <SectionHead
            id="picks-heading"
            title="Editor’s picks"
            description="Analysis, guides and commentary our editors think are worth your time this week."
          />
          <div className="picks">
            {picks.map((a) => (
              <Story key={a.id} article={a} variant="card" />
            ))}
          </div>
        </section>
      ) : null}

      <div className="container">
        <AdSlot slot="home-leaderboard" />
      </div>

      <section className="band" aria-labelledby="explore-heading">
        <div className="container">
          <SectionHead
            id="explore-heading"
            title="Explore the stack"
            description="Our coverage follows the layers of a modern marketing stack, from the data underneath to the intelligence on top. Pick a layer to see the reporting, analysis and guides for it."
            link={{ href: '/topics', label: 'All topics' }}
          />
          <StackMap />
        </div>
      </section>

      {analysis.length ? (
        <section className="band band--surface" aria-labelledby="analysis-heading">
          <div className="container">
            <SectionHead
              id="analysis-heading"
              title="Marketing technology analysis"
              description="Deeper reads on stack strategy, automation architecture, data and intent, marketing operations and revenue technology. Opinion is always labeled."
            />
            <div className={`grid ${analysis.length > 2 ? 'grid--4' : 'grid--2'}`}>
              {analysis.map((a) => (
                <Story key={a.id} article={a} variant="card" />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {software.length ? (
        <section className="container band" aria-labelledby="software-heading">
          <SectionHead
            id="software-heading"
            title="Software and vendor intelligence"
            description={
              <>
                Comparisons, buying guides and vendor profiles. Vendors cannot buy placement or a
                better assessment, and every commercial relationship is disclosed on the page.{' '}
                <Link href="/how-we-evaluate-software">How we evaluate software</Link>.
              </>
            }
            link={{ href: '/software', label: 'Software comparisons' }}
          />
          <div className="grid grid--4">
            {software.map((item) =>
              item.kind === 'article' ? (
                <Story key={`a-${item.doc.id}`} article={item.doc} variant="card" />
              ) : (
                <article key={`${item.kind}-${item.doc.id}`} className="story story--card">
                  <div className="label-row">
                    <span className="format-tag">
                      {item.kind === 'comparison'
                        ? 'Comparison'
                        : item.kind === 'vendor'
                          ? 'Vendor profile'
                          : 'Product profile'}
                    </span>
                  </div>
                  <h3 className="story__title">
                    <Link href={item.doc.path || '#'}>
                      {'title' in item.doc ? item.doc.title : item.doc.name}
                    </Link>
                  </h3>
                  <p className="story__standfirst">
                    {'standfirst' in item.doc ? item.doc.standfirst : item.doc.summary}
                  </p>
                  {item.doc.lastReviewedAt ? (
                    <p className="meta">
                      <span>Reviewed {formatDay(item.doc.lastReviewedAt)}</span>
                    </p>
                  ) : null}
                </article>
              ),
            )}
          </div>
        </section>
      ) : null}

      {research.length || glossaryPicks.length ? (
        <section className="container band" aria-labelledby="research-heading">
          <SectionHead
            id="research-heading"
            title="Research and guides"
            description="Evergreen guides, frameworks and explainers, plus research with its methodology published alongside."
            link={{ href: '/resources', label: 'Resource center' }}
          />
          <div className="grid grid--4">
            {research.map((a) => (
              <Story key={a.id} article={a} variant="card" />
            ))}
            {glossaryPicks.map((t) => (
              <article key={`g-${t.id}`} className="story story--card">
                <div className="label-row">
                  <FormatTag format={null} />
                  <span className="format-tag">Glossary</span>
                </div>
                <h3 className="story__title">
                  <Link href={t.path || `/glossary/${t.slug}`}>{t.term}</Link>
                </h3>
                <p className="story__standfirst">{t.shortDefinition}</p>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <div className="container band">
        <NewsletterBlock settings={settings} source="home" />
      </div>
    </>
  )
}
