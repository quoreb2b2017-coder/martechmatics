import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import {
  Breadcrumbs,
  EmptyState,
  PageHead,
  Pagination,
  SectionHead,
  pageNumber,
} from '@/components/Common'
import { InquiryForm } from '@/components/Forms'
import { NewsletterBlock } from '@/components/Newsletter'
import { RichText } from '@/components/RichText'
import { Story } from '@/components/Story'
import {
  NEWS_TYPES,
  SECTIONS,
  formatsInFamily,
  isSectionKey,
  type NewsTypeKey,
  type SectionKey,
} from '@/lib/constants'
import { formatDay } from '@/lib/dates'
import {
  findArticles,
  getCategories,
  getCategoryCounts,
  getPageBySlug,
  getSiteSettings,
} from '@/lib/queries'
import { buildMetadata } from '@/lib/seo'
import type { LexicalDoc } from '@/lib/text'

type Params = { section: string }
type Search = { page?: string; type?: string }

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<Params>
  searchParams: Promise<Search>
}): Promise<Metadata> {
  const { section } = await params
  const { page, type } = await searchParams
  if (isSectionKey(section)) {
    const label = SECTIONS[section].label
    const filtered =
      section === 'news' && type && type in NEWS_TYPES ? NEWS_TYPES[type as NewsTypeKey] : null
    return buildMetadata({
      title: filtered
        ? `${filtered}: ${label}`
        : section === 'news'
          ? 'Marketing technology news'
          : `${label} coverage`,
      description: SECTIONS[section].description,
      path: `/${section}`,
      // Paged and filtered views stay out of the index; page one is canonical.
      noIndex: pageNumber(page) > 1 || !!type,
    })
  }
  const doc = await getPageBySlug(section)
  if (!doc) return {}
  return buildMetadata({
    title: doc.title,
    description: doc.summary,
    path: doc.path || `/${doc.slug}`,
    seo: doc.seo,
  })
}

async function SectionPage({
  section,
  page,
  type,
}: {
  section: SectionKey
  page: number
  type?: string
}) {
  const [categories, counts] = await Promise.all([getCategories(), getCategoryCounts()])
  const pillars = categories.filter((c) => !c.parent && c.section === section)
  const pillarIds = pillars.map((p) => p.id)
  const isNews = section === 'news'
  const newsType = isNews && type && type in NEWS_TYPES ? (type as NewsTypeKey) : undefined
  const analysisFilter = isNews && type === 'analysis'

  const result = await findArticles({
    where: isNews
      ? analysisFilter
        ? { format: { in: formatsInFamily('analysis') } }
        : {
            and: [
              { format: { in: formatsInFamily('news') } },
              ...(newsType ? [{ newsType: { equals: newsType } }] : []),
            ],
          }
      : { primaryCategory: { in: pillarIds } },
    page,
    limit: 15,
  })
  if (page > 1 && result.docs.length === 0) notFound()

  const subcats = categories.filter((c) => {
    const parentId = typeof c.parent === 'object' ? c.parent?.id : c.parent
    return parentId && pillarIds.includes(parentId) && (counts.get(c.id) ?? 0) > 0
  })
  const settings = await getSiteSettings()

  return (
    <>
      <PageHead
        title={isNews ? 'News' : SECTIONS[section].label}
        image={isNews ? settings.pageImages?.news : pillars.find((p) => p.image)?.image}
        lede={SECTIONS[section].description}
        below={
          <>
            {isNews ? (
              <nav className="filters" aria-label="Filter news">
                <Link href="/news" aria-current={!type ? 'page' : undefined}>
                  Latest
                </Link>
                {Object.entries(NEWS_TYPES).map(([key, label]) => (
                  <Link
                    key={key}
                    href={`/news?type=${key}`}
                    aria-current={type === key ? 'page' : undefined}
                  >
                    {label}
                  </Link>
                ))}
                <Link href="/news?type=analysis" aria-current={analysisFilter ? 'page' : undefined}>
                  Editorial analysis
                </Link>
              </nav>
            ) : pillars.some((p) => (counts.get(p.id) ?? 0) > 0) ? (
              <nav className="filters" aria-label="Topics in this section">
                {pillars
                  .filter((p) => (counts.get(p.id) ?? 0) > 0)
                  .map((p) => (
                    <Link key={p.id} href={p.path || `/topics/${p.slug}`}>
                      {p.name}
                    </Link>
                  ))}
                {subcats.map((c) => (
                  <Link key={c.id} href={c.path || `/topics/${c.slug}`}>
                    {c.name}
                  </Link>
                ))}
              </nav>
            ) : null}
          </>
        }
      >
        <Breadcrumbs items={[{ name: SECTIONS[section].label, path: `/${section}` }]} />
      </PageHead>

      <div className="container listing listing--with-aside">
        <div>
          {result.docs.length === 0 ? (
            <EmptyState
              title={
                isNews ? 'No news in this view yet' : 'Coverage for this section is on its way'
              }
            >
              <p>
                {isNews
                  ? 'Our newsroom publishes reported stories here as they are confirmed. Try another filter, or browse our guides in the meantime.'
                  : 'Editors have not published anything here yet. Browse our guides or sign up for the briefing to hear when they do.'}
              </p>
              <p>
                <Link className="btn btn--quiet btn--small" href="/resources">
                  Browse research and guides
                </Link>
              </p>
            </EmptyState>
          ) : (
            <>
              {page === 1 && !isNews && result.docs[0] ? (
                <Story article={result.docs[0]} variant="lead" heading="h2" priority />
              ) : null}
              <div style={{ marginTop: page === 1 && !isNews ? '2rem' : 0 }}>
                {(page === 1 && !isNews ? result.docs.slice(1) : result.docs).map((a) => (
                  <Story key={a.id} article={a} variant="row" heading="h2" showStandfirst />
                ))}
              </div>
              <Pagination
                page={page}
                totalPages={result.totalPages}
                basePath={`/${section}`}
                params={type ? { type } : {}}
              />
            </>
          )}
        </div>
        <aside className="article-aside" aria-label="More from MartechMatics">
          {!isNews && pillars.length ? (
            <div className="aside-box">
              <h2>Topic hubs</h2>
              <ul className="link-list">
                {pillars.map((p) =>
                  (counts.get(p.id) ?? 0) > 0 ? (
                    <li key={p.id}>
                      <Link href={p.path || `/topics/${p.slug}`}>{p.name}</Link>
                    </li>
                  ) : null,
                )}
              </ul>
            </div>
          ) : null}
          <div className="aside-box">
            <h2>About our coverage</h2>
            <p className="meta">
              <span>
                News stories are reported from primary sources and checked by an editor before
                publication. Corrections are noted on the story. Read our{' '}
                <Link href="/editorial-standards">editorial standards</Link>.
              </span>
            </p>
          </div>
        </aside>
      </div>

      <div className="container band">
        <NewsletterBlock
          settings={settings}
          source={`/${section}`}
          headingId="section-newsletter"
        />
      </div>
    </>
  )
}

export default async function SectionOrPage({
  params,
  searchParams,
}: {
  params: Promise<Params>
  searchParams: Promise<Search>
}) {
  const { section } = await params
  const sp = await searchParams
  if (isSectionKey(section))
    return <SectionPage section={section} page={pageNumber(sp.page)} type={sp.type} />

  const doc = await getPageBySlug(section)
  if (!doc) notFound()

  return (
    <>
      <PageHead title={doc.title} lede={doc.summary} image={doc.image}>
        <Breadcrumbs items={[{ name: doc.title, path: doc.path || `/${doc.slug}` }]} />
      </PageHead>
      <div className="container listing listing--with-aside">
        <div>
          <RichText data={doc.body as LexicalDoc} />
          {doc.template === 'contact' ? (
            <section style={{ marginTop: '2.5rem' }} aria-labelledby="contact-form">
              <SectionHead id="contact-form" title="Write to the newsroom" />
              <InquiryForm variant="contact" />
            </section>
          ) : null}
          {doc.template === 'advertise' ? (
            <section style={{ marginTop: '2.5rem' }} aria-labelledby="advertise-form">
              <SectionHead id="advertise-form" title="Talk to our commercial team" />
              <InquiryForm variant="advertise" />
            </section>
          ) : null}
          {doc.lastReviewedAt ? (
            <p className="meta" style={{ marginTop: '2.5rem' }}>
              <span>Last reviewed {formatDay(doc.lastReviewedAt)}</span>
            </p>
          ) : null}
        </div>
        <aside className="article-aside" aria-label="Related pages">
          <div className="aside-box">
            <h2>Our standards</h2>
            <ul className="link-list">
              <li>
                <Link href="/editorial-standards">Editorial standards</Link>
              </li>
              <li>
                <Link href="/corrections-policy">Corrections policy</Link>
              </li>
              <li>
                <Link href="/sponsored-content-policy">Sponsored content policy</Link>
              </li>
              <li>
                <Link href="/affiliate-disclosure">Affiliate disclosure</Link>
              </li>
              <li>
                <Link href="/how-we-evaluate-software">How we evaluate software</Link>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </>
  )
}
