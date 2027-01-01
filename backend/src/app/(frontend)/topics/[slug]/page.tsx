import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Breadcrumbs, PageHead, Pagination, SectionHead, pageNumber } from '@/components/Common'
import { TopicLabel } from '@/components/Labels'
import { Story } from '@/components/Story'
import type { Category, SoftwareCategory } from '@/payload-types'
import { LAYERS, SECTIONS, isSectionKey, type LayerKey } from '@/lib/constants'
import { populated, populatedMany } from '@/lib/docs'
import {
  findArticles,
  getActiveSoftwareCategoryIds,
  getCategories,
  getCategoryCounts,
  getGlossaryTerms,
} from '@/lib/queries'
import { buildMetadata } from '@/lib/seo'

type Params = { slug: string }
type Search = { page?: string }

async function loadHub(slug: string) {
  const [categories, counts] = await Promise.all([getCategories(), getCategoryCounts()])
  const category = categories.find((c) => c.slug === slug)
  // Hubs without published coverage do not exist publicly.
  if (!category || (counts.get(category.id) ?? 0) === 0) return null
  const parent =
    populated(category.parent as Category | string) ??
    (category.parent ? (categories.find((c) => c.id === category.parent) ?? null) : null)
  const children = categories.filter(
    (c) =>
      (typeof c.parent === 'object' ? c.parent?.id : c.parent) === category.id &&
      (counts.get(c.id) ?? 0) > 0,
  )
  return { category, parent, children, total: counts.get(category.id) ?? 0 }
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<Params>
  searchParams: Promise<Search>
}): Promise<Metadata> {
  const { slug } = await params
  const { page } = await searchParams
  const hub = await loadHub(slug)
  if (!hub) return {}
  return buildMetadata({
    title: hub.category.seo?.title || `${hub.category.name}: news, analysis and guides`,
    description: hub.category.description,
    path: hub.category.path || `/topics/${slug}`,
    seo: hub.category.seo,
    noIndex: pageNumber(page) > 1,
  })
}

export default async function TopicHub({
  params,
  searchParams,
}: {
  params: Promise<Params>
  searchParams: Promise<Search>
}) {
  const { slug } = await params
  const page = pageNumber((await searchParams).page)
  const hub = await loadHub(slug)
  if (!hub) notFound()
  const { category, parent, children } = hub
  const field = parent ? 'subcategory' : 'primaryCategory'
  const where = { [field]: { equals: category.id } }

  const [latest, guides, analysis, glossary, activeSoftware] = await Promise.all([
    findArticles({ where, page, limit: 12 }),
    page === 1
      ? findArticles({ where, families: ['resource', 'research', 'software'], limit: 4 })
      : null,
    page === 1 ? findArticles({ where, families: ['analysis', 'opinion'], limit: 3 }) : null,
    page === 1 ? getGlossaryTerms() : null,
    page === 1 ? getActiveSoftwareCategoryIds() : null,
  ])
  if (latest.docs.length === 0) notFound()

  const shown = new Set<string>()
  const [lead, ...rest] = latest.docs
  if (lead) shown.add(lead.id)
  const guideItems = (guides?.docs ?? []).filter((a) => !shown.has(a.id) && shown.add(a.id))
  const analysisItems = (analysis?.docs ?? []).filter((a) => !shown.has(a.id) && shown.add(a.id))
  const restItems = page === 1 ? rest.filter((a) => !shown.has(a.id)) : latest.docs
  const terms = (glossary ?? []).filter((t) => {
    const c = typeof t.category === 'object' ? t.category?.id : t.category
    return c === category.id || (parent ? false : children.some((ch) => ch.id === c))
  })
  const softwareCats = populatedMany(
    (parent
      ? (parent.softwareCategories as Array<SoftwareCategory | string>)
      : category.softwareCategories) as Array<SoftwareCategory | string>,
  ).filter((s) => activeSoftware?.has(String(s.id)))
  const section = (parent ?? category).section
  const crumbs = [
    ...(section && isSectionKey(section)
      ? [{ name: SECTIONS[section].label, path: `/${section}` }]
      : []),
    ...(parent ? [{ name: parent.name, path: parent.path || `/topics/${parent.slug}` }] : []),
    { name: category.name, path: category.path || `/topics/${category.slug}` },
  ]

  return (
    <>
      <PageHead
        title={category.name}
        image={category.image ?? parent?.image}
        lede={category.description}
        below={
          <>
            {children.length ? (
              <nav className="filters" aria-label={`Topics within ${category.name}`}>
                {children.map((c) => (
                  <Link key={c.id} href={c.path || `/topics/${c.slug}`}>
                    {c.name}
                  </Link>
                ))}
              </nav>
            ) : null}
          </>
        }
      >
        <Breadcrumbs items={crumbs} />
        <div className="label-row">
          {parent ? (
            <TopicLabel category={parent} />
          ) : (
            <span className="topic-label" data-layer={category.layer ?? 'strategy'}>
              {LAYERS[(category.layer ?? 'strategy') as LayerKey].label}
            </span>
          )}
        </div>
      </PageHead>

      <div className="container listing listing--with-aside">
        <div>
          {page === 1 && lead ? (
            <Story article={lead} variant="lead" heading="h2" priority />
          ) : null}
          {restItems.length ? (
            <section style={{ marginTop: page === 1 ? '2.5rem' : 0 }} aria-labelledby="hub-latest">
              <h2 id="hub-latest" className="visually-hidden">
                Latest in {category.name}
              </h2>
              {restItems.map((a) => (
                <Story key={a.id} article={a} variant="row" heading="h3" showStandfirst />
              ))}
            </section>
          ) : null}
          <Pagination
            page={page}
            totalPages={latest.totalPages}
            basePath={category.path || `/topics/${category.slug}`}
          />
        </div>
        <aside className="article-aside" aria-label={`More on ${category.name}`}>
          {category.readerQuestions?.length ? (
            <div className="aside-box">
              <h2>What this hub covers</h2>
              <ul className="link-list">
                {category.readerQuestions.map((q) => (
                  <li key={q.id ?? q.question}>
                    <span className="link-list__item">{q.question}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {terms.length ? (
            <div className="aside-box">
              <h2>Key terms</h2>
              <ul className="link-list">
                {terms.slice(0, 8).map((t) => (
                  <li key={t.id}>
                    <Link href={t.path || `/glossary/${t.slug}`}>{t.term}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {softwareCats.length ? (
            <div className="aside-box">
              <h2>Software coverage</h2>
              <ul className="link-list">
                {softwareCats.map((s) => (
                  <li key={s.id}>
                    <Link href={s.path || `/software/${s.slug}`}>{s.name}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </aside>
      </div>

      {guideItems.length ? (
        <section className="band band--surface" aria-labelledby="hub-guides">
          <div className="container">
            <SectionHead
              id="hub-guides"
              title="Guides and explainers"
              link={{ href: '/resources', label: 'Resource center' }}
            />
            <div className={`grid ${guideItems.length > 2 ? 'grid--4' : 'grid--2'}`}>
              {guideItems.map((a) => (
                <Story key={a.id} article={a} variant="card" />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {analysisItems.length ? (
        <section className="container band" aria-labelledby="hub-analysis">
          <SectionHead id="hub-analysis" title="Analysis and commentary" />
          <div className={`grid ${analysisItems.length > 2 ? 'grid--3' : 'grid--2'}`}>
            {analysisItems.map((a) => (
              <Story key={a.id} article={a} variant="card" />
            ))}
          </div>
        </section>
      ) : null}
    </>
  )
}
