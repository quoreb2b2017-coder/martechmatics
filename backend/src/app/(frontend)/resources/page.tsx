import type { Metadata } from 'next'
import Link from 'next/link'

import { Breadcrumbs, EmptyState, PageHead, Pagination, pageNumber } from '@/components/Common'
import { Story } from '@/components/Story'
import { RESOURCE_FILTERS, formatsInFamily } from '@/lib/constants'
import { findArticles, getGlossaryTerms, getSiteSettings } from '@/lib/queries'
import { buildMetadata } from '@/lib/seo'

type Search = { page?: string; type?: string }

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Search>
}): Promise<Metadata> {
  const { type, page } = await searchParams
  const filter = RESOURCE_FILTERS.find((f) => f.key === type)
  return buildMetadata({
    title: filter
      ? `${filter.label}: Research and guides`
      : 'Research and guides for B2B marketers',
    description:
      'Practical guides, frameworks, playbooks, templates and explainers on marketing technology, plus research with published methodology.',
    path: '/resources',
    noIndex: !!type || pageNumber(page) > 1,
  })
}

export default async function ResourcesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { type, page: rawPage } = await searchParams
  const page = pageNumber(rawPage)
  const filter = RESOURCE_FILTERS.find((f) => f.key === type)
  const formats = filter ? filter.formats : formatsInFamily('resource', 'research')
  const [result, glossary] = await Promise.all([
    findArticles({ formats, page, limit: 15 }),
    getGlossaryTerms(),
  ])

  return (
    <>
      <PageHead
        title="Research and guides"
        image={(await getSiteSettings()).pageImages?.resources}
        lede="Evergreen resources you can put to work: how-to guides, frameworks, playbooks, templates and explainers. Research reports show who conducted them and how."

        below={
          <>
            <nav className="filters" aria-label="Filter resources">
              <Link href="/resources" aria-current={!filter ? 'page' : undefined}>
                Everything
              </Link>
              {RESOURCE_FILTERS.map((f) => (
                <Link
                  key={f.key}
                  href={`/resources?type=${f.key}`}
                  aria-current={filter?.key === f.key ? 'page' : undefined}
                >
                  {f.label}
                </Link>
              ))}
              {glossary.length ? <Link href="/glossary">Glossary</Link> : null}
            </nav>
          </>
        }
      >
        <Breadcrumbs items={[{ name: 'Research and guides', path: '/resources' }]} />
      </PageHead>
      <div className="container listing listing--with-aside">
        <div>
          {result.docs.length ? (
            <>
              {result.docs.map((a) => (
                <Story key={a.id} article={a} variant="row" heading="h2" showStandfirst />
              ))}
              <Pagination
                page={page}
                totalPages={result.totalPages}
                basePath="/resources"
                params={type ? { type } : {}}
              />
            </>
          ) : (
            <EmptyState title={`No ${filter?.label.toLowerCase() ?? 'resources'} yet`}>
              <p>
                Editors have not published anything in this format yet. Browse everything else in
                the resource center.
              </p>
              <p>
                <Link className="btn btn--quiet btn--small" href="/resources">
                  See all resources
                </Link>
              </p>
            </EmptyState>
          )}
        </div>
        <aside className="article-aside" aria-label="More resources">
          {glossary.length ? (
            <div className="aside-box">
              <h2>Glossary</h2>
              <p className="meta">
                <span>Plain definitions of {glossary.length} marketing technology terms.</span>
              </p>
              <ul className="link-list">
                {glossary.slice(0, 6).map((t) => (
                  <li key={t.id}>
                    <Link href={t.path || `/glossary/${t.slug}`}>{t.term}</Link>
                  </li>
                ))}
              </ul>
              <Link className="section-head__link" href="/glossary">
                Full glossary
              </Link>
            </div>
          ) : null}
          <div className="aside-box">
            <h2>About our research</h2>
            <p className="meta">
              <span>
                We only call something original research when we designed and ran it ourselves.
                Every report shows its method, sample and limitations.{' '}
                <Link href="/editorial-standards#research-methodology">Our research standards</Link>
              </span>
            </p>
          </div>
        </aside>
      </div>
    </>
  )
}
